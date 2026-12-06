"""Shared disposable fixture directory for Node and independent native readers."""
import os,tempfile
from pathlib import Path
DIRECTORY=Path(os.environ.get('DEKA_TEST_OUTPUT',str(Path(tempfile.gettempdir())/'deka-wallprint-tests'))).resolve()
DIRECTORY.mkdir(parents=True,exist_ok=True)
def output(name):return str(DIRECTORY/name)
