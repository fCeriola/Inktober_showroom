from tempfile import TemporaryDirectory
from unittest.mock import patch
from pathlib import Path
from io import BytesIO
from PIL import Image
import app

with TemporaryDirectory() as tmp, patch.object(app, 'ROOT', Path(tmp)):
    folder = Path(tmp)/'disegni'
    folder.mkdir()
    client = app.app.test_client()
    assert client.get('/').status_code == 200
    file = folder/'Luna.png'
    Image.new('RGB',(1400,800)).save(file)
    key = next(iter(app.catalog()))
    assert key.encode() in client.get('/').data
    assert client.get('/originale/'+key).data == file.read_bytes()
    assert Image.open(BytesIO(client.get('/miniatura/'+key).data)).width == 1100
    url = '/richiedi/'+key
    assert client.post(url).status_code == 404
    assert '<form' not in client.get('/').text
    assert 'Richiedi' not in client.get('/').text
