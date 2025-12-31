# Publishing to GitHub

This guide walks you through publishing this plugin to GitHub.

## Step 1: Create GitHub Repository

1. Go to [GitHub](https://github.com) and sign in
2. Click the **+** icon in the top right and select **New repository**
3. Fill in the details:
   - **Repository name**: `design-to-data`
   - **Description**: Extract comprehensive design data from Figma selections into structured JSON
   - **Visibility**: Public (recommended) or Private
   - **DO NOT** initialize with README, .gitignore, or license (we already have these)
4. Click **Create repository**

## Step 2: Update package.json

Replace `YOUR_USERNAME` in `package.json` with your actual GitHub username:

```json
"repository": {
  "type": "git",
  "url": "https://github.com/YOUR_USERNAME/design-to-data.git"
},
"bugs": {
  "url": "https://github.com/YOUR_USERNAME/design-to-data/issues"
},
"homepage": "https://github.com/YOUR_USERNAME/design-to-data#readme"
```

Also update the `author` field with your name.

## Step 3: Update README.md

In `README.md`, replace `YOUR_USERNAME` in the installation section with your GitHub username.

## Step 4: Push to GitHub

Run these commands (replace YOUR_USERNAME with your GitHub username):

```bash
git remote add origin https://github.com/YOUR_USERNAME/design-to-data.git
git branch -M main
git push -u origin main
```

## Step 5: Configure Repository Settings (Optional)

On GitHub, go to your repository settings and:

1. **About section** (top right):
   - Add description: "Extract comprehensive design data from Figma selections into structured JSON"
   - Add topics: `figma`, `plugin`, `json`, `design-to-code`, `developer-tools`
   - Add website (if you have one)

2. **Enable GitHub Actions**:
   - The workflow is already configured in `.github/workflows/test.yml`
   - It will run tests automatically on push and pull requests

3. **Add a repository image** (optional):
   - Use the icon you generate for the plugin

## Step 6: Create a Release (Optional)

1. Go to **Releases** on your GitHub repository
2. Click **Create a new release**
3. Tag version: `v1.0.0`
4. Release title: `v1.0.0 - Initial Release`
5. Describe what's included in this release
6. Click **Publish release**

## What's Included

Your repository now has:

- ✅ Comprehensive README with features, installation, and usage
- ✅ MIT License
- ✅ Contributing guidelines
- ✅ Issue templates (bug reports and feature requests)
- ✅ GitHub Actions workflow for automated testing
- ✅ Proper .gitignore
- ✅ Well-structured package.json with metadata

## Next Steps

After publishing:

1. Share your repository link with the community
2. Consider submitting to Figma Community (requires approval)
3. Add a screenshot or demo GIF to the README
4. Create documentation for the JSON output format
5. Build a website or landing page (optional)

## Need Help?

- [GitHub Docs - Creating a repository](https://docs.github.com/en/repositories/creating-and-managing-repositories/creating-a-new-repository)
- [GitHub Docs - Pushing to a remote](https://docs.github.com/en/get-started/using-git/pushing-commits-to-a-remote-repository)
