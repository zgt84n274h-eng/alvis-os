import argparse
import os
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
parser = argparse.ArgumentParser()
parser.add_argument('--host', default='127.0.0.1')
parser.add_argument('--port', type=int, default=5173)
args, _ = parser.parse_known_args()
os.chdir('docs')
ThreadingHTTPServer((args.host,args.port), SimpleHTTPRequestHandler).serve_forever()
