from orkeflow_engine.models import Lead


def make_lead(**overrides) -> Lead:
    values = {
        "id": "3582f9b4-6b82-442f-82b9-cb11425e9458",
        "name": "Ayşe Yılmaz",
        "email": "ayse@ornek.com",
        "site": "https://ornek.com/",
        "need": "Teklif toplama süreci elle yürüyor, otomatikleştirmek istiyoruz.",
    }
    return Lead(**{**values, **overrides})
