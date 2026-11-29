from dataclasses import dataclass


@dataclass(frozen=True)
class TeamMember:
    initials: str
    name: str
    role: str
    description: str


@dataclass(frozen=True)
class Milestone:
    year: str
    title: str
    description: str


@dataclass(frozen=True)
class FeatureCard:
    number: str
    title: str
    description: str
    url_name: str = ""


@dataclass(frozen=True)
class NavigationItem:
    label: str
    url_name: str
    active_page: str
