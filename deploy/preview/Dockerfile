FROM python:3.12-alpine AS base
RUN apk add --no-cache libreoffice-impress font-noto-cjk font-liberation fontconfig && fc-cache -f
# Standalone Impress on Alpine may install a soffice binary that cannot start UNO.
RUN apk add --no-cache libreoffice && soffice --version

FROM base
WORKDIR /srv
COPY convert.py .
USER 65534:65534
ENTRYPOINT ["python3", "-IB", "/srv/convert.py"]
