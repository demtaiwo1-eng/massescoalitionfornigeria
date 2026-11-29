# MCN advertisements

Upload image adverts into this folder to have them displayed automatically after the next GitHub Pages build.

Supported formats: JPG, JPEG, PNG, WEBP, GIF and AVIF. Keep filenames short and use web-optimised images.

Optional: create or edit `manifest.json` to set a title, advertiser, click-through URL and accessible image description. Example:

```json
[
  {
    "file": "sample-ad.jpg",
    "title": "Shop local products",
    "advertiser": "Example Advertiser",
    "href": "https://example.com",
    "alt": "Promotional banner for local products"
  }
]
```

Without a manifest entry, the image is still picked up automatically. Its click-through destination defaults to the MCN contact page for advertising enquiries. Uploading an image to this folder and committing it to the publishing source triggers a new build.
