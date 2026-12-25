## Overview

This repository contains the source code for my personal portfolio website, showcasing my skills and experience in Data Science, AI, Machine Learning, and tinkering with web technologies. The website serves as a comprehensive online presence, highlighting my projects, work experience, and technical abilities.

## Features

- **Homepage**: Portrait and introduction, three main projects on a 3D laptop, three smaller experiments, the city journey, writing, and contact.
- **About** (`/about`): Career history, education, portrait, and capabilities linked to project evidence.
- **Case studies** (`/work/[slug]`): Dedicated project pages with architecture, screenshots, results, limitations, and next-project navigation.
- **Recorded comparison** (`/work/qlora`): Four saved base-versus-fine-tuned outputs with prompt selection and metric highlighting. No inference service or API key is needed.
- **Writing** (`/writing`): Technical notes linked to the underlying project evidence.
- **Contact**: A form for visitors to get in touch with me directly.

## Technology Stack

- **Frontend**: React.js with Next.js for server-side rendering and routing
- **Styling**: CSS design tokens, responsive layouts, and accessible native navigation
- **3D Graphics**: Three.js through React Three Fiber (the laptop and the city journey)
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
- `src/data/writing.js`: three editorial notes expanded from the original Field Notes. Review the wording before publishing.
- `src/data/qlora-comparisons.json`: verbatim copy of `qlora-multilingual-finetuning/eval/comparison_results.json`. Update from that source when the experiment changes; the viewer calculates ratios using its benchmark rule.
- `public/pranav-portrait.jpg`: the portrait. `public/pranav-portrait-cutout.webp` is the same photograph with the background removed, in the same 2:3 frame, so the two line up exactly.
- `public/journey/*.webp`: frames saved from the 3D city scene. Save them again if the scene changes.

Case studies and articles have individual canonical URLs and share metadata. The sitemap includes all published routes.

## Motion and interaction

Every section is a complete static page first. A small script in `src/app/layout.jsx` then adds two classes to `<html>`, and the styles and components build on them:

- `motion`: the visitor has not asked for reduced motion. Adds Lenis, GSAP reveals, and the hero sequence.
- `stage`: WebGL 2 and enough memory, cores, and height are available. Adds the two pinned 3D scenes. If a scene fails or loses its context, the class is removed and the static section returns.

The pieces:

- **Hero** (`Hero.jsx`): the name sits behind the cut-out portrait. Scrolling opens the original photograph around it, then lights up the introduction word by word. If the portrait changes, update `HEAD_X` and `HEAD_TOP`.
- **Selected work** (`Projects.jsx`, `LaptopScene.jsx`): one 3D laptop shows each project. The lid closes and reopens between projects. A click on Case study hands the screen over to the project cover through a cross-document view transition.
- **City journey** (`CityJourney.jsx`, `CityJourneyScene.jsx`): Singapore to Abu Dhabi and Dubai, modelled in code. It is an artistic composition, not an accurate map, and not a claim of work experience in Dubai. Rendering stops offscreen.
- Links between pages are plain `<a>` elements on purpose. Cross-document view transitions need real navigation.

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
