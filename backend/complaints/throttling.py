"""Atomic per-user rate limiting for complaint submissions."""

from datetime import timedelta
from math import ceil

from django.db.models import Q
from django.utils import timezone
from rest_framework.exceptions import Throttled

from accounts.models import User
from localization import translate

COMPLAINT_SUBMISSION_INTERVAL = timedelta(minutes=1)


def reserve_complaint_submission(user_id: int, *, now=None) -> None:
    """Reserve one complaint submission for a user.

    Call this after serializer validation and inside the same transaction as
    saving the complaint. The conditional update keeps two concurrent requests
    from both reserving the same one-minute window.
    """
    current_time = now or timezone.now()
    earliest_allowed = current_time - COMPLAINT_SUBMISSION_INTERVAL

    updated_rows = (
        User.objects.filter(pk=user_id)
        .filter(
            Q(last_complaint_submitted_at__isnull=True)
            | Q(last_complaint_submitted_at__lte=earliest_allowed)
        )
        .update(last_complaint_submitted_at=current_time)
    )
    if updated_rows:
        return

    last_submitted_at = (
        User.objects.filter(pk=user_id)
        .values_list("last_complaint_submitted_at", flat=True)
        .first()
    )
    wait_seconds = 1
    if last_submitted_at is not None:
        retry_at = last_submitted_at + COMPLAINT_SUBMISSION_INTERVAL
        wait_seconds = max(1, ceil((retry_at - current_time).total_seconds()))

    raise Throttled(
        wait=wait_seconds,
        detail=translate("complaints.rate_limit"),
    )
