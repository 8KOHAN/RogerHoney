from rest_framework.throttling import UserRateThrottle


class ComplaintSubmissionThrottle(UserRateThrottle):
    """Allow an authenticated account to submit one complaint per minute."""

    scope = "complaint_submission"
    default_detail = "You can submit one complaint per minute. Please try again shortly."
