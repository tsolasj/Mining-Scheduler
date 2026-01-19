# Mining Scheduler

A professional underground mining scheduler web application with Gantt charts, resource management, critical path analysis, and Monte Carlo simulation.

## Features

- **Interactive Gantt Chart** - Drag to reschedule, link dependencies, multiple grouping options
- **Resource Management** - Track equipment and crew allocation, detect conflicts
- **S-Curve Analysis** - Plan vs actual with forecast projections
- **Monte Carlo Simulation** - Probabilistic NPV analysis
- **WBS Roll-ups** - Hierarchical work breakdown structure
- **Baseline Management** - Save and compare schedule versions
- **Exclusion Constraints** - Prevent activities from overlapping (ventilation, re-entry)
- **Auto-Save** - Data persists in browser localStorage
- **Import/Export** - Excel and JSON file support

---

## Quick Start (Local Development)

### Prerequisites
- [Node.js](https://nodejs.org/) version 18 or higher
- npm (comes with Node.js)

### Steps

1. **Open terminal/command prompt** in this folder

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start development server:**
   ```bash
   npm run dev
   ```

4. **Open browser** to `http://localhost:3000`

---

## Deploy to Vercel (Recommended - Free)

### Option A: Via Vercel Dashboard (Easiest)

1. **Create accounts:**
   - [GitHub](https://github.com) (if you don't have one)
   - [Vercel](https://vercel.com) (sign up with GitHub)

2. **Push code to GitHub:**
   - Create new repository on GitHub
   - Upload these files (or use git):
     ```bash
     git init
     git add .
     git commit -m "Initial commit"
     git branch -M main
     git remote add origin https://github.com/YOUR_USERNAME/mining-scheduler.git
     git push -u origin main
     ```

3. **Deploy on Vercel:**
   - Go to [vercel.com/new](https://vercel.com/new)
   - Click "Import" next to your repository
   - Click "Deploy"
   - Wait ~1 minute
   - Your app is live at `https://your-project.vercel.app`

### Option B: Via Vercel CLI

1. **Install Vercel CLI:**
   ```bash
   npm install -g vercel
   ```

2. **Deploy:**
   ```bash
   vercel
   ```
   Follow the prompts. First deployment creates project, subsequent runs update it.

---

## Deploy to Netlify (Alternative - Free)

### Option A: Drag and Drop

1. **Build the project:**
   ```bash
   npm run build
   ```

2. **Go to [netlify.com/drop](https://app.netlify.com/drop)**

3. **Drag the `dist` folder** to the browser

4. **Done!** You get a URL like `random-name.netlify.app`

### Option B: Via Git

1. Push to GitHub (same as Vercel steps)
2. Go to [app.netlify.com](https://app.netlify.com)
3. Click "Add new site" > "Import an existing project"
4. Select your GitHub repo
5. Build settings:
   - Build command: `npm run build`
   - Publish directory: `dist`
6. Click "Deploy"

---

## Custom Domain (Optional)

Both Vercel and Netlify offer free custom domains:

1. **Buy a domain** from Namecheap, Google Domains, Cloudflare, etc. (~$10-15/year)

2. **In Vercel/Netlify:**
   - Go to project settings > Domains
   - Add your domain
   - Follow DNS configuration instructions

---

## Project Structure

```
mining-scheduler-app/
├── index.html          # Entry HTML file
├── package.json        # Dependencies and scripts
├── vite.config.js      # Build configuration
├── public/
│   └── favicon.svg     # Browser tab icon
└── src/
    ├── main.jsx        # React entry point
    └── MiningScheduler.jsx  # Main application (all-in-one)
```

---

## Data Persistence

- **Auto-save**: All changes automatically save to browser localStorage
- **Export Project**: Save complete project as JSON file (for backup/sharing)
- **Import Project**: Load JSON file to restore project
- **Export Excel**: Export data to multi-sheet Excel workbook
- **Import Excel**: Import activities/resources from Excel

### Limitations

- Data is stored **per browser** (not synced between devices)
- Clearing browser data will erase saved project
- For team collaboration, regularly export and share JSON files

---

## Future Enhancements (Phase 2+)

To add user accounts and cloud storage:

1. **Supabase** (recommended)
   - Free tier includes database + authentication
   - [supabase.com](https://supabase.com)

2. **Firebase**
   - Alternative with similar features
   - [firebase.google.com](https://firebase.google.com)

---

## Troubleshooting

### "npm not found"
Install Node.js from [nodejs.org](https://nodejs.org)

### Port 3000 already in use
Edit `vite.config.js` and change the port number

### Build fails
Make sure all dependencies installed: `npm install`

### Data not saving
- Check browser allows localStorage
- Try incognito mode to test fresh

---

## Support

For issues or feature requests, contact the development team.

---

## License

MIT License - feel free to modify and use commercially.
