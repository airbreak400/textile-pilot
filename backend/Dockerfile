FROM python:3.13-slim

WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    DJANGO_SETTINGS_MODULE=config.settings

RUN pip install --no-cache-dir \
    "django>=5.1,<6.0" \
    djangorestframework \
    django-cors-headers \
    requests \
    "psycopg[binary]" \
    gunicorn

COPY . /app/

EXPOSE 8000

CMD ["sh", "-c", "python manage.py migrate --noinput && python manage.py shell -c 'from core.models import Factory; from core.management.commands.seed_demo import seed_all_demo_data; Factory.objects.exists() or seed_all_demo_data()' && gunicorn config.wsgi:application --bind 0.0.0.0:${PORT:-8000} --workers 2"]
