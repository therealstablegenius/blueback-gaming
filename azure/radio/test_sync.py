import http.server, json, pathlib, tempfile, threading, unittest, urllib.parse
import sync


class Blobs(http.server.BaseHTTPRequestHandler):
    files, fail = {}, False

    def do_GET(self):
        path, _, query = self.path.partition("?")
        if self.fail or self.headers["Authorization"] != "Bearer t":
            return self.send_error(403)
        if "comp=list" in query:
            names = sorted(self.files); second = "marker=2" in query
            page = names[1:] if second else names[:1]
            body = ("<R><Blobs>" + "".join(f"<Blob><Name>{n}</Name><Properties><Content-Length>{len(self.files[n])}</Content-Length><Etag>{hash(self.files[n])}</Etag></Properties></Blob>" for n in page)
                    + "</Blobs><NextMarker>" + ("" if second or len(names) < 2 else "2") + "</NextMarker></R>").encode()
        else:
            body = self.files[urllib.parse.unquote(path[len("/radio/"):])]
        self.send_response(200); self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body)

    def log_message(self, *a): pass


class SyncTest(unittest.TestCase):
    def test_mirror(self):
        srv = http.server.ThreadingHTTPServer(("127.0.0.1", 0), Blobs); threading.Thread(target=srv.serve_forever, daemon=True).start()
        base, media = f"http://127.0.0.1:{srv.server_port}/radio", pathlib.Path(tempfile.mkdtemp())
        tracks = lambda: sorted(p.relative_to(media).as_posix() for p in media.rglob("*") if p.is_file() and p.name != ".index.json")
        Blobs.files = {"kc/My Song.mp3": b"one", "shows/a/b.mp3": b"two", "kc/../../x.mp3": b"bad", "notes.txt": b"bad"}
        sync.sync(base, "t", media); self.assertEqual(tracks(), ["kc/My Song.mp3", "shows/a/b.mp3"])
        Blobs.files = {"kc/My Song.mp3": b"new"}
        sync.sync(base, "t", media); self.assertEqual(tracks(), ["kc/My Song.mp3"])
        self.assertEqual((media / "kc/My Song.mp3").read_bytes(), b"new")
        Blobs.fail = True
        with self.assertRaises(OSError): sync.sync(base, "t", media)
        self.assertEqual(tracks(), ["kc/My Song.mp3"])
        srv.shutdown()


if __name__ == "__main__":
    unittest.main()
