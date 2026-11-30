from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError


class Command(BaseCommand):
    help = "Grant the custom React administration role to an existing account by email."

    def add_arguments(self, parser):
        parser.add_argument("email", type=str, help="Email address of the existing account")

    def handle(self, *args, **options):
        email = options["email"].strip().lower()
        user_model = get_user_model()
        user = user_model.objects.filter(email__iexact=email).first()

        if user is None:
            raise CommandError(f"No account found for email: {email}")

        user.role = user_model.Role.ADMIN
        user.loves_bees = True
        user.save(update_fields=("role", "loves_bees", "is_staff"))

        self.stdout.write(self.style.SUCCESS(
            f"Custom admin access enabled for {user.username} ({user.email})."
        ))
