## Overview

This repository contains the source code for my personal portfolio website, showcasing my skills and experience in Data Science, AI, Machine Learning, and tinkering with web technologies. The website serves as a comprehensive online presence, highlighting my projects, work experience, and technical abilities.

## Features

- **Homepage**: A silicon wafer with the name on it, the chip, server and phone story, five main projects on a 3D laptop, smaller experiments, the city journey, writing, and contact.
- **Appearance**: Light, dark or automatic, and five accent colours, from the button in the navigation. The choice is kept in the browser.
- **About** (`/about`): Career history, education, portrait, and capabilities linked to project evidence.
- **Case studies** (`/work/[slug]`): Dedicated project pages with architecture, screenshots, results, limitations, and next-project navigation.
- **Recorded comparison** (`/work/qlora`): Four saved base-versus-fine-tuned outputs with prompt selection and metric highlighting. No inference service or API key is needed.
- **Writing** (`/writing`): Technical notes linked to the underlying project evidence.
- **Contact**: A form for visitors to get in touch with me directly.

## Technology Stack

- **Frontend**: React.js with Next.js for server-side rendering and routing
- **Styling**: CSS design tokens, responsive layouts, and accessible native navigation
- **3D Graphics**: Three.js through React Three Fiber (the wafer, the server and phone, and the laptop). The city journey is a film path traced in Blender and played by scrolling
- **Animation**: GSAP ScrollTrigger and SplitText, Lenis smooth scrolling, and native view transitions
- **Deployment**: Vercel

## Getting Started

To run this project locally, follow these steps:

1. Clone the repository:
   ```
   git clone https://github.com/Pranav63/Portfolio.git
   ```

2. Navigate to the project directory:
   ```
   cd Portfolio
   ```

3. Install dependencies:
   ```
   npm install
   ```

4. Run the development server:
   ```
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000) in your browser to view the website.

## Project Structure

- `/public`: Static assets
- `/src`: Source code
  - `/components`: Reusable React components
  - `/app`: Next.js App Router pages, metadata, and the contact API
  - `/styles`: Global styles and theme configuration
  - `/lib`: Utility functions and configurations

## Content maintenance

- `src/data/portfolio.js`: career and project facts.
- `src/data/caseStudies.js`: case-study context, status, and metric qualifications.
- `src/data/writing.js`: the notes, newest first. The home page shows the first four. `source` is optional; leave it out when the repository is private.
- `src/data/qlora-comparisons.json`: verbatim copy of `qlora-multilingual-finetuning/eval/comparison_results.json`. Update from that source when the experiment changes; the viewer calculates ratios using its benchmark rule.
- `src/data/portfolio.js` also sets the project order: the first five are on the laptop, and the last two are the pair of pictures under the smaller experiments. Leave out `github` for a private repository and `live` for a site that is not public.
- `public/pranav-portrait.jpg`: the portrait on the About page.
- `public/pranav-avatar.jpg`: the small photo beside the contact form, cropped from the portrait, with the street sign behind him removed.
- `public/wafer-*.webp` and `public/story/*.webp`: frames saved from the 3D scenes, for visitors without WebGL or with reduced motion. Save them again if a scene changes, under a new file name, because optimized images are cached by name.
- `public/journey/wide` and `public/journey/tall`: the frames of the city film, for landscape and portrait screens. `still-1.webp` to `still-4.webp` are single frames for visitors who do not get the film. See "The city film" below.

Case studies and articles have individual canonical URLs and share metadata. The sitemap includes all published routes.

## Motion and interaction

Every section is a complete static page first. A small script in `src/app/layout.jsx` then adds two classes to `<html>`, and the styles and components build on them:

- `motion`: the visitor has not asked for reduced motion. Adds Lenis, GSAP reveals, and the hero sequence.
- `stage`: WebGL 2 and enough memory, cores, and height are available. Adds the 3D scenes. If a scene fails or loses its context, the class is removed and the static section returns.

The pieces:

- **Hero** (`Hero.jsx`, `HeroScene.jsx`, `wafer.js`): a silicon wafer drawn by one fragment shader, with the name standing on it. The cursor carries the light. Scrolling dives into a single chip.
- **Chip, server, phone** (`Story.jsx`, `StoryScene.jsx`, `storyTextures.js`): starts on the hero's last frame and pulls back three times. `STOPS` is the camera script. The server's small front display is the phone at that size, so the camera can fly into one and out of the other. The phone's screen is drawn for this site and shows nothing from a real product.
- **Selected work** (`Projects.jsx`, `LaptopScene.jsx`): one laptop opens once and shows each project. In between, `ScreenTiles.jsx` breaks the screen into tiles that form a shape from the next project (cloth, pages, a globe, a bar chart) and land as its screen. `HOLDS` sets where it rests. A click on Case study hands the screen over to the project cover through a cross-document view transition.
- **City journey** (`CityJourney.jsx`, `JourneyFilm.jsx`): Singapore to Abu Dhabi and Dubai. Four shots play on one canvas as the page scrolls. The player loads every sixteenth frame first, then fills the gaps, and keeps only the frames near the playhead decoded. It is an artistic composition, not an accurate map, and not a claim of work experience in Dubai.
- **Appearance** (`theme.js`, `ThemeMenu.jsx`): colours are `light-dark()` pairs in `base.css`. The script in `layout.jsx` applies the saved choice before first paint, and the scenes listen for `themechange`.
- Links between pages are plain `<a>` elements on purpose. Cross-document view transitions need real navigation.

## The city film

The buildings, the aircraft, the sky and the water are built in Python and rendered with Cycles. The scripts are in `scripts/journey`, one file for each shot. They need Blender's Python module (`pip install bpy`).

```
cd scripts/journey
python film.py singapore --at 0,0.5,1 --size 960x540 --out /tmp/test          # quick look
python film.py singapore --frames 40 --size 1600x900 --samples 72 --out frames/wide
python film.py singapore --frames 30 --size 780x1560 --samples 64 --out frames/tall
cd ../.. && node scripts/journey/encode.mjs scripts/journey/frames/wide public/journey/wide
```

The shots are `singapore`, `flight`, `abudhabi` and `dubai`. Their order, overlap and frame counts are set at the top of `JourneyFilm.jsx`.

## Contact Form

The contact form uses an email API to send messages directly to my Gmail account. Ensure you have set up the necessary environment variables for the email service to function correctly.

## Deployment

This project is set up for easy deployment on platforms like Vercel or Netlify. Follow the platform-specific instructions for deploying a Next.js application.

## Contributing

While this is a personal portfolio website, I'm open to suggestions and improvements. Feel free to open an issue or submit a pull request if you have any ideas or find any bugs.

## License

MIT License

---

Created with ❤️ by Pranav Arora
