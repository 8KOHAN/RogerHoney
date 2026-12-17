"""Operations related to sending customer-support replies."""

import logging

from django.conf import settings
from django.core.mail import send_mail

from complaints.models import ComplaintReply

logger = logging.getLogger(__name__)


EMAIL_FAILURE_MESSAGE = "Email delivery failed. Check the server email settings and retry."


def send_complaint_reply_email(reply: ComplaintReply) -> ComplaintReply:
    """Send a saved reply and record delivery state without losing the reply on email errors."""
    complaint = reply.complaint
    subject = f"ROGER HONEY — response to your request #{complaint.pk}"
    body = (
        f"Hello {complaint.full_name},\n\n"
        f"The ROGER HONEY team has responded to your request #{complaint.pk}.\n\n"
        f"Our response:\n{reply.message}\n\n"
        "Thank you for contacting ROGER HONEY.\n"
    )

    try:
        sent_count = send_mail(
            subject=subject,
            message=body,
            from_email=settings.DEFAULT_FROM_EMAIL,
            recipient_list=[complaint.email],
            fail_silently=False,
        )
        if sent_count != 1:
            raise RuntimeError("The email backend did not confirm delivery.")
    except Exception:
        logger.exception(
            "Unable to send support reply email (complaint_id=%s, reply_id=%s).",
            complaint.pk,
            reply.pk,
        )
        reply.email_status = ComplaintReply.EmailStatus.FAILED
        reply.email_error = EMAIL_FAILURE_MESSAGE
    else:
        if settings.EMAIL_BACKEND == "django.core.mail.backends.console.EmailBackend":
            # The console backend is useful locally but does not contact the customer.
            reply.email_status = ComplaintReply.EmailStatus.FAILED
            reply.email_error = "The console email backend does not deliver to customers. Configure SMTP and retry."
        else:
            reply.email_status = ComplaintReply.EmailStatus.SENT
            reply.email_error = ""

    reply.save(update_fields=("email_status", "email_error"))
    return reply
