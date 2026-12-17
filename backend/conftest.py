"""Project-wide pytest configuration."""

import os
from pathlib import Path

from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent

# Load local environment variables before Django settings are imported.
load_dotenv(BASE_DIR / ".env")

# Provide a fallback for test environments without a configured SECRET_KEY.
if not os.environ.get("SECRET_KEY"):
    os.environ["SECRET_KEY"] = "pytest-only-not-for-production"