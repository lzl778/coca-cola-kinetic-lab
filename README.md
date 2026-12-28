# COCA-COLA // 2.8°C KINETIC LAB

> **Unofficial 3D Interactive WebGL & ASMR Concept Showcase**  
> **Live Experience:** [https://coca-cola-kinetic-lab.web.app](https://coca-cola-kinetic-lab.web.app)  
> Designed & Engineered by **Lee** ([@lzl778](https://github.com/lzl778))

An avant-garde, zero-backend 3D Scrollytelling and interactive product showcase built with **Three.js (WebGL)** and the **Web Audio API**.

## Key Highlights

- **Prologue · Pull-Tab Ice Breaker**: Macro close-up of a frosted aluminum pull-tab. Clicking or pulling down physically levers the 3D tab open, vents pressurized CO₂ mist, and synthesizes a multi-stage metallic pull-tab snap & fizz ASMR sound in real time via Web Audio API.
- **Act I · 2.8°C Micro-Chill Choreography**: Smooth scroll-driven camera spline gliding across 270 instanced refractive 3D condensation droplets (`IOR 1.333`), sliding gravity water beads, and ascending carbonation micro-bubbles.
- **Act II · The Classic Trinity 360° Sandbox**:
  - **Free 360° Drag & Inertia Spin** on desktop and touch devices.
  - **Real-Time Edition Switcher**: Instant 2K procedural PBR material & studio rim-light morphing across **Original Taste (Crimson Lacquer)**, **Zero Sugar (Matte Obsidian)**, and **Diet Silver (Anisotropic Brushed Aluminum)**.
  - **Shake & Fizz Physics**: Spring-damped cylinder shake triggering pressurized carbonation eruptions and stereo slosh/fizz acoustics.

## Architecture

- **Zero External Asset Dependencies**: All 2K PBR wrap-around labels, condensation bump textures, studio softbox HDRI reflection maps, 3D sleek 330ml geometry, and ASMR audio effects are generated procedurally in pure ES Modules (`public/js/`).
- **Static Hosting Ready**: Configured out of the box for **Firebase Hosting** (`firebase.json`) or any static CDN.

## Local Preview

```bash
python -m http.server 8080 --directory public
```

Then open `http://localhost:8080`.

## Disclaimer

**Unofficial Concept Project — Non-Commercial Portfolio Study.**  
This project is an independent creative web engineering demonstration created by Lee. It is **not** affiliated with, endorsed, sponsored, or approved by The Coca-Cola Company. All referenced trademarks and brand elements belong to their respective owners.
