from dataclasses import dataclass


@dataclass(frozen=True)
class ApiaryCard:
    name: str
    location: str
    description: str
    hive_count: int
    established_year: int | None = None
