from django.views.generic import ListView

from .content import ApiaryCard
from .models import Apiary


class ApiaryListView(ListView):
    model = Apiary
    template_name = "apiaries/apiaries.html"
    context_object_name = "apiaries"

    def get_queryset(self):
        return Apiary.objects.all()

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        if not context["apiaries"]:
            context["apiaries"] = [
                ApiaryCard("Пасіка ROGER HONEY", "Одеська область", "Невелика пасіка для щоденних спостережень, сезонної роботи та уважного догляду за бджолиними сім'ями.", 7),
            ]
        context.update(
            {
                "active_page": "apiaries",
                "apiary_data": {
                    "title": "Наші пасіки",
                    "description": "Кожна пасіка має власні умови, сезонні особливості та щоденну історію.",
                    "is_database_content": Apiary.objects.exists(),
                },
            }
        )
        return context
