from django.contrib import messages
from django.urls import reverse_lazy
from django.views.generic.edit import FormView

from .forms import ComplaintForm


class ComplaintView(FormView):
    template_name = "complaints/complaint.html"
    form_class = ComplaintForm
    success_url = reverse_lazy("complaint")

    def form_valid(self, form):
        form.save()
        messages.success(
            self.request,
            "Скаргу успішно надіслано. Дякуємо, що допомагаєте нам ставати кращими.",
        )
        return super().form_valid(form)

    def get_context_data(self, **kwargs):
        context = super().get_context_data(**kwargs)
        context.update(
            {
                "active_page": "complaint",
                "complaint_data": {
                    "title": "Форма скарги",
                    "description": "Розкажіть, що сталося, — ми уважно розглянемо ваше звернення.",
                },
            }
        )
        return context
