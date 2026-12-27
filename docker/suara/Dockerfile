FROM python:3.12-slim
RUN pip install --no-cache-dir faster-whisper==1.2.1 "av<16" requests
RUN python -c "from faster_whisper import WhisperModel; WhisperModel('small', device='cpu', compute_type='int8', download_root='/model')"
