# Blueback Radio: AXIOM0 AutoDJ, Icecast stream server and music sync, one image.
FROM python:3.12-slim-bookworm
ARG AXIOM0=a599b4e1e242f8b2b468fe42dc6dac64192017b9
RUN apt-get update && apt-get install -y --no-install-recommends ffmpeg icecast2 espeak-ng && rm -rf /var/lib/apt/lists/*
ADD https://github.com/therealstablegenius/axiom0/archive/${AXIOM0}.tar.gz /tmp/axiom0.tar.gz
RUN mkdir /opt/axiom0 && tar -xzf /tmp/axiom0.tar.gz -C /opt/axiom0 --strip-components=1 && rm /tmp/axiom0.tar.gz && pip install --no-cache-dir /opt/axiom0
COPY azure/radio/icecast.sh azure/radio/sync.py /opt/radio/
RUN useradd -u 1000 -m radio && mkdir -p /media /state && chown radio /media /state
USER radio
ENV BLUEBACK_MEDIA=/media BLUEBACK_STATE=/state PYTHONUNBUFFERED=1
CMD ["python","/opt/axiom0/integrations/blueback_radio/streamer.py"]
