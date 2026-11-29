from dataclasses import dataclass


@dataclass(frozen=True)
class NewsCard:
    number: str
    date: str
    category: str
    title: str
    description: str
    slug: str = ""
