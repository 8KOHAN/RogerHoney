"""API endpoints for support requests and administrator replies."""

from django.db import transaction
from django.db.models import Count, Max, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from api.permissions import IsAdminRole
from complaints.models import Complaint, ComplaintReply
from complaints.serializers import ComplaintReplySerializer, ComplaintSerializer, ComplaintStatusSerializer
from complaints.services import send_complaint_reply_email
from complaints.throttling import reserve_complaint_submission


class ComplaintViewSet(
    mixins.CreateModelMixin,
    mixins.ListModelMixin,
    mixins.RetrieveModelMixin,
    mixins.DestroyModelMixin,
    viewsets.GenericViewSet,
):
    """Allow customers to submit requests and administrators to manage them."""

    serializer_class = ComplaintSerializer
    queryset = Complaint.objects.all()

    def get_permissions(self):
        if self.action == "create":
            return [IsAuthenticated()]
        return [IsAdminRole()]

    def perform_create(self, serializer):
        """Apply the per-user limit only after the submitted data is valid.

        The timestamp reservation and complaint creation share one transaction,
        so a failed save does not consume the one-minute allowance.
        """
        with transaction.atomic():
            reserve_complaint_submission(self.request.user.pk)
            serializer.save()

    @action(detail=True, methods=("post",), url_path="delete")
    def delete_complaint(self, request, pk=None):
        """Keep the POST delete endpoint used by the existing admin UI."""
        complaint = self.get_object()
        complaint.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    def get_queryset(self):
        queryset = (
            Complaint.objects.annotate(
                replies_count=Count("replies", distinct=True),
                last_reply_at=Max("replies__created_at"),
            )
            .order_by("-updated_at", "-created_at")
        )

        status_filter = self.request.query_params.get("status", "").strip()
        if status_filter:
            valid_statuses = {value for value, _label in Complaint.Status.choices}
            if status_filter not in valid_statuses:
                raise ValidationError({"status": "Choose a valid complaint status."})
            queryset = queryset.filter(status=status_filter)

        search = self.request.query_params.get("search", "").strip()
        if search:
            queryset = queryset.filter(
                Q(full_name__icontains=search)
                | Q(email__icontains=search)
                | Q(phone__icontains=search)
                | Q(order_number__icontains=search)
                | Q(message__icontains=search)
            )
        return queryset

    def get_serializer_class(self):
        if self.action == "update_status":
            return ComplaintStatusSerializer
        if self.action in ("replies", "retry_reply_email"):
            return ComplaintReplySerializer
        return ComplaintSerializer

    @action(detail=True, methods=("patch",), url_path="status")
    def update_status(self, request, pk=None):
        complaint = self.get_object()
        serializer = ComplaintStatusSerializer(complaint, data=request.data)
        serializer.is_valid(raise_exception=True)
        complaint = serializer.save()
        response_data = ComplaintSerializer(
            complaint,
            context=self.get_serializer_context(),
        ).data
        return Response(response_data, status=status.HTTP_200_OK)

    @action(detail=True, methods=("get", "post"), url_path="replies")
    def replies(self, request, pk=None):
        complaint = self.get_object()

        if request.method == "GET":
            replies = complaint.replies.select_related("author").all()
            serializer = ComplaintReplySerializer(replies, many=True, context=self.get_serializer_context())
            return Response(serializer.data)

        serializer = ComplaintReplySerializer(data=request.data, context=self.get_serializer_context())
        serializer.is_valid(raise_exception=True)
        reply = serializer.save(complaint=complaint, author=request.user)
        send_complaint_reply_email(reply)

        if complaint.status == Complaint.Status.NEW:
            complaint.status = Complaint.Status.IN_PROGRESS
            complaint.save(update_fields=("status", "updated_at"))
        else:
            complaint.updated_at = timezone.now()
            complaint.save(update_fields=("updated_at",))

        return Response(ComplaintReplySerializer(reply).data, status=status.HTTP_201_CREATED)

    @action(
        detail=True,
        methods=("post",),
        url_path=r"replies/(?P<reply_id>[^/.]+)/retry-email",
    )
    def retry_reply_email(self, request, pk=None, reply_id=None):
        complaint = self.get_object()
        reply = get_object_or_404(ComplaintReply.objects.select_related("author", "complaint"), pk=reply_id, complaint=complaint)

        if reply.email_status == ComplaintReply.EmailStatus.SENT:
            return Response(
                {"detail": "This reply has already been sent by email."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        send_complaint_reply_email(reply)
        return Response(ComplaintReplySerializer(reply).data, status=status.HTTP_200_OK)
