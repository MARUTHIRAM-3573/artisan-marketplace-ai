import os
import shutil
import tempfile
import logging
from typing import Optional
from app.config import settings

logger = logging.getLogger(__name__)

_WHISPER_MODEL = None


def setup_ffmpeg_path():
    """
    Ensures that imageio-ffmpeg's static binary is on PATH for Whisper.
    """
    try:
        import imageio_ffmpeg
        ffmpeg_exe = imageio_ffmpeg.get_ffmpeg_exe()
        ffmpeg_dir = os.path.dirname(ffmpeg_exe)
        
        # Ensure a binary named ffmpeg.exe exists in that folder
        ffmpeg_alias = os.path.join(ffmpeg_dir, "ffmpeg.exe")
        if not os.path.exists(ffmpeg_alias):
            try:
                shutil.copyfile(ffmpeg_exe, ffmpeg_alias)
            except Exception as e:
                logger.warning(f"Could not copy ffmpeg alias: {e}")

        # Prepend to system PATH if not present
        current_path = os.environ.get("PATH", "")
        if ffmpeg_dir not in current_path:
            os.environ["PATH"] = f"{ffmpeg_dir};{current_path}"
            logger.info(f"Added ffmpeg directory to PATH: {ffmpeg_dir}")
    except Exception as e:
        logger.warning(f"Could not setup imageio-ffmpeg: {e}")


setup_ffmpeg_path()


def get_whisper_model():
    """
    Lazy singleton loader for Whisper speech-to-text model.
    """
    global _WHISPER_MODEL
    if _WHISPER_MODEL is None:
        import whisper
        model_name = settings.WHISPER_MODEL
        logger.info(f"Loading Whisper model: '{model_name}'...")
        _WHISPER_MODEL = whisper.load_model(model_name)
    return _WHISPER_MODEL


def transcribe_audio(audio_bytes: bytes, file_ext: str = ".wav") -> str:
    """
    Transcribes audio bytes using Whisper and returns the recognized text.
    Temporary audio file is unconditionally removed after transcription.
    """
    if not audio_bytes or len(audio_bytes) < 100:
        raise ValueError("Audio file is empty or too short for processing")

    setup_ffmpeg_path()
    model = get_whisper_model()

    temp_audio_path = None
    try:
        # Write to temporary file for Whisper
        with tempfile.NamedTemporaryFile(delete=False, suffix=file_ext) as tmp:
            tmp.write(audio_bytes)
            tmp.flush()
            temp_audio_path = tmp.name

        # Run transcription with automatic language detection or English/Hindi support
        result = model.transcribe(
            temp_audio_path,
            fp16=False,  # CPU friendly
            task="transcribe",
        )
        text = result.get("text", "").strip()
        return text
    except Exception as e:
        logger.error(f"Whisper transcription failed: {e}")
        raise RuntimeError(f"Audio transcription error: {str(e)}")
    finally:
        # Strictly delete temporary audio file per architecture requirement
        if temp_audio_path and os.path.exists(temp_audio_path):
            try:
                os.remove(temp_audio_path)
            except Exception as ex:
                logger.warning(f"Failed to delete temp audio file: {ex}")
