# Creator Yatra - PWA Icons

This directory should contain the following icon files for the PWA:

## Required Icons

1. **favicon.ico** (16x16, 32x32, 48x48)
   - Standard favicon for browsers

2. **logo192.png** (192x192)
   - Used for Android home screen
   - Should be a square icon with your app logo

3. **logo512.png** (512x512)
   - Used for splash screens and high-res displays
   - Should be a square icon with your app logo

## How to Create Icons

### Option 1: Use an Online Tool
1. Go to https://realfavicongenerator.net/ or https://pwa-asset-generator.netlify.app/
2. Upload your logo (preferably 1024x1024 PNG with transparent background)
3. Download all generated icons
4. Place them in this `public` folder

### Option 2: Use Existing Logo
If you have a logo file:
1. Resize to 512x512 pixels (save as logo512.png)
2. Resize to 192x192 pixels (save as logo192.png)
3. Convert to ICO format for favicon.ico

### Recommended Design
- Use your brand colors (#667eea purple gradient)
- Ensure logo is centered with some padding
- Use transparent background or white background
- Make sure text/icons are clearly visible at small sizes

## Current Status
⚠️ **Placeholder icons needed**

Replace these files with your actual app icons:
- [ ] favicon.ico
- [ ] logo192.png
- [ ] logo512.png

## Testing Icons
After adding icons:
1. Run `npm start`
2. Open browser DevTools > Application > Manifest
3. Check that all icons load correctly
4. Test installation on mobile device
