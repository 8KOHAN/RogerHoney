from django.views.generic import ListView

from .content import NewsCard
from .models import Article


class NewsListView(ListView):
    model = Article
    template_name = "journal/news.html"
    context_object_name = "news_items"

    def get_queryset(self):
        return Article.objects.filter(is_published=True)

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        articles = context["news_items"]
        if articles:
            context["news_items"] = [
                NewsCard(
                    f"{index:02d}",
                    "НОТАТКА З ПАСІКИ",
                    "СТАТТЯ",
                    article.title,
                    article.excerpt,
                    article.slug,
                )
                for index, article in enumerate(articles, start=1)
            ]
        else:
            context["news_items"] = [
                NewsCard("01", "СЕЗОННІСТЬ", "ВЕСНА", "Перші теплі дні на пасіці", "Після зимового спокою починається новий природний цикл. Бджоли поступово повертаються до активного життя.", "first-warm-days"),
                NewsCard("02", "СПОСТЕРЕЖЕННЯ", "БДЖОЛИ", "Життя всередині вулика", "Як організована бджолина сім'я, чим займаються робочі бджоли та чому кожна з них важлива.", "life-inside-the-hive"),
                NewsCard("03", "ПРОДУКТИ ПАСІКИ", "МЕД", "Від квітки до меду", "Нектар, бджоли, стільники та щоденна робота пасічника — історія знайомого золотого продукту.", "from-flower-to-honey"),
            ]
        context.update(
            {
                "active_page": "news",
                "journal_data": {"items": context["news_items"], "count": len(context["news_items"])},
            }
        )
        return context
