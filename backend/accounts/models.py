from django.contrib.auth.models import AbstractUser, BaseUserManager
from django.db import models
from django.utils.translation import gettext_lazy as _


class UserManager(BaseUserManager):
    """Create users with normalized email addresses and safe default roles."""

    use_in_migrations = True

    def create_user(self, username, email, password=None, **extra_fields):
        if not username:
            raise ValueError("A username is required.")
        if not email:
            raise ValueError("An email address is required.")

        email = self.normalize_email(email).strip().lower()
        extra_fields.setdefault("role", User.Role.USER)
        extra_fields.setdefault("loves_bees", False)
        user = self.model(username=username, email=email, **extra_fields)
        user.set_password(password)
        user.save(using=self._db)
        return user

    def create_superuser(self, username, email, password=None, **extra_fields):
        extra_fields.setdefault("is_staff", True)
        extra_fields.setdefault("is_superuser", True)
        extra_fields.setdefault("role", User.Role.ADMIN)
        extra_fields.setdefault("loves_bees", True)

        if extra_fields.get("is_staff") is not True:
            raise ValueError("A superuser must have is_staff=True.")
        if extra_fields.get("is_superuser") is not True:
            raise ValueError("A superuser must have is_superuser=True.")

        return self.create_user(username, email, password, **extra_fields)


class User(AbstractUser):
    class Role(models.TextChoices):
        USER = "user", _("Користувач")
        ADMIN = "admin", _("Адміністратор")

    email = models.EmailField(unique=True, verbose_name=_("Електронна пошта"))
    role = models.CharField(
        max_length=16,
        choices=Role.choices,
        default=Role.USER,
        db_index=True,
        verbose_name=_("Роль"),
    )
    loves_bees = models.BooleanField(default=False, verbose_name=_("Любить бджіл"))
    can_comment = models.BooleanField(default=True, verbose_name=_("Може коментувати"))
    last_complaint_submitted_at = models.DateTimeField(
        null=True,
        blank=True,
        editable=False,
        verbose_name=_("Час останнього звернення"),
    )
    avatar_background = models.CharField(
        max_length=20,
        choices=(
            ("honey", _("Медовий")),
            ("forest", _("Лісовий")),
            ("ocean", _("Морський")),
            ("plum", _("Сливовий")),
            ("rose", _("Рожевий")),
            ("slate", _("Графітовий")),
        ),
        default="honey",
        verbose_name=_("Тло аватара"),
    )
    avatar_letter = models.CharField(max_length=1, default="R", verbose_name=_("Літера аватара"))

    objects = UserManager()
    REQUIRED_FIELDS = ["email"]

    class Meta:
        verbose_name = _("Користувач")
        verbose_name_plural = _("Користувачі")

    def save(self, *args, **kwargs):
        self.email = (self.email or "").strip().lower()
        if self.is_superuser:
            self.role = self.Role.ADMIN
        self.is_staff = self.role == self.Role.ADMIN or self.is_superuser
        super().save(*args, **kwargs)

    def __str__(self):
        return self.username
