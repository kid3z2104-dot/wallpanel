# Native print worker

For server-side CMYK conversion and large file rendering. RGB PDF/TIFF already work in the web app without this worker.

1. Deploy this directory as a Docker service behind HTTPS, with sufficient memory and `PRINT_ENGINE_TOKEN` set to a strong random secret. Limit inbound traffic to the app/backend as appropriate. Run one worker process unless memory limits and concurrency are adjusted.
2. Configure the existing Site runtime secrets: `PRINT_ENGINE_URL` (HTTPS origin), `PRINT_ENGINE_TOKEN` (same secret). Redeploy the Site to apply them.
3. In the app choose PDF or TIFF, CMYK, and upload the printer's specific ICC profile. The browser sends the prepared sRGB panel and ICC to the Site; the Site relays it to this engine.

The engine uses LittleCMS via Pillow for actual color conversion, TIFF LZW with ICC, and PDF image XObjects with an ICCBased color space. It does not claim PDF/X certification or BigTIFF support. PDF scale 1:10 must be enlarged by 1000% at the printer. Review the target printer/RIP's compatibility and print a test.

Local development: `pip install -r requirements.txt`, set `PRINT_ENGINE_TOKEN`, then `uvicorn server:app --port 8080`. This local address is not a deployed HTTPS origin and cannot be reached by the hosted Site until exposed through your own suitable service.

Do not put API keys, tokens or customer images into the container source or Git. Incoming image processing is memory-intensive; configure service request-size limits, request timeouts and resource caps.
