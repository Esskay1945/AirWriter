# ✋ Air Writer

A real-time hand gesture detection application that lets you draw in the air using your webcam. Air Writer turns separate handwritten letters and digits into editable text in Times New Roman. Built with MediaPipe Hands and vanilla JavaScript.

🚀 **[Try Live Demo](https://airwriter.netlify.app/)** 🚀

## 📖 About

Air Writer transforms your hand into a virtual paintbrush, enabling you to create digital art through intuitive gestures captured by your webcam. Using Google's MediaPipe hand tracking technology, the application recognizes finger positions in real-time and translates them into natural drawing movements on a digital canvas. Pinch your thumb and index finger to write, hold a fist to download the artwork, or hold an open palm to clear the page. No special hardware required—just a webcam and your creativity.

## 🎨 Features

- **Real-time Hand Tracking**: Powered by Google's MediaPipe Hands library
- **Gesture Recognition**: 
  - 🤏 Pinch thumb and index finger to draw
  - ✊ Hold a fist to download your artwork
  - ✋ Hold an open palm to clear the canvas
- **Handwriting recognition**: Converts separate letters and digits into text, including spacing and new lines. Click a character to correct it.
- **Customizable Brush**: Choose from 4 colors and adjustable brush sizes (2-20px)
- **Auto-save Strokes**: Automatically captures and displays your drawing strokes
- **Live FPS Counter**: Monitor performance in real-time
- **Glass-morphism UI**: Modern, sleek interface with blur effects
- **Smooth Drawing**: Adaptive smoothing and brief tracking-loss recovery for steady strokes

## 🚀 Quick Start

### 🌐 Try It Online

**Visit the live demo**: [https://airwriter.netlify.app/](https://airwriter.netlify.app/)

No installation required! Just allow camera access and start drawing in the air.

---

### 💻 Run Locally

#### Prerequisites

- Modern web browser with webcam access (Chrome, Edge, or Firefox recommended)
- Local web server (due to MediaPipe CORS requirements)

### Installation

1. **Clone or download** this repository

2. **Start a local server** in the project directory:

   Using Python:
   ```bash
   # Python 3
   python -m http.server 8000
   
   # Python 2
   python -m SimpleHTTPServer 8000
   ```

   Using Node.js:
   ```bash
   npx serve
   ```

   Using VS Code:
   - Install "Live Server" extension
   - Right-click `index.html` → "Open with Live Server"

3. **Open in browser**: Navigate to `http://localhost:8000`

4. **Allow camera access** when prompted

## 🎯 How to Use

### Drawing
1. **Position yourself** in front of the camera
2. **Pinch your thumb and index finger** to start writing.
3. **Release the pinch** to lift the pen. Make additional strokes over the same spot to finish a letter such as T.
4. **Write separate letters from left to right.** Leave a larger horizontal gap for a space. Move down and return to the left to start another line.
5. **Pause briefly after writing.** The recognized text updates automatically. Select any character to correct its value or case.

### Controls
- **Change Color**: Click the color buttons in the control panel
- **Adjust Brush Size**: Use the slider to change brush thickness
- **Clear Canvas**: Click "Clear Canvas" or hold an open palm for about a second to clear the current ink and text. Saved snapshots stay in the gallery.
- **Download Art**: Click "Download Art" or hold a fist briefly
- **View Saved Strokes**: Check the "Saved Strokes" gallery on the left panel

### Gesture Reference

| Gesture | Action |
|---------|--------|
| 🤏 **Pinch** (Thumb and index fingertips close together) | Write on the canvas |
| ✊ **Hold Fist** (All fingers closed) | Download the drawing as a PNG |
| ✋ **Hold Open Palm** (All fingers extended) | Clear canvas |

## 🏗️ Project Structure

```
air-writer/
├── index.html          # Main HTML structure
├── style.css           # Styling and animations
├── script.js           # Camera, drawing, and gesture controls
├── pinch.js            # Pinch thresholds and tracking recovery
├── handwriting-layout.js
├── handwriting-model.js
├── transcript.js
├── model/              # Browser-ready handwriting weights and license
└── README.md          # Documentation
```

## 🛠️ Technical Details

### Technologies Used

- **MediaPipe Hands**: Hand tracking and landmark detection
- **HTML5 Canvas**: Drawing surface and video rendering
- **Vanilla JavaScript**: No frameworks, pure JS
- **CSS3**: Glass-morphism effects and animations
- **Google Fonts**: Outfit & JetBrains Mono

### Key Parameters

```javascript
// Hand Detection Settings
maxNumHands: 1
modelComplexity: 1
minDetectionConfidence: 0.6
minTrackingConfidence: 0.55

// Gesture Timing
palmHoldMs: 900       // Hold before clearing the canvas
fistHoldMs: 350       // Hold before downloading the drawing
```

### Gesture Recognition Logic

The app uses landmark positions to detect gestures:

- **Pinch**: Thumb-to-index distance relative to palm size, with separate thresholds for engaging and releasing
- **Fist**: All fingertips below their respective MCP joints
- **Open Palm**: All four fingers extended above their joints

### Handwriting recognition

The browser groups nearby strokes into printed characters and uses their positions to infer spaces and lines. The model recognizes English letters and digits. Write each character separately. Dotted underlines flag uncertain guesses. Some upper- and lowercase letter shapes share a model class and display in lowercase by default.

The bundled weights are an 8-bit conversion of the [MIT-licensed EMNIST Balanced model by Areeba Ghaffar](https://github.com/AreebaGhaffar/deep-learning-handwritten-recognition/tree/c63f1436adfe42aedc7d0c64a7096431681f2ad2) ([license](model/LICENSE)). Recognition runs on-device.

## 🎨 Customization

### Adding More Colors

Edit the color picker in `index.html`:

```html
<button class="color-btn" data-color="#YOUR_COLOR" style="background: #YOUR_COLOR;" aria-label="New brush color" aria-pressed="false"></button>
```

### Changing Brush Size Range

Update the slider in `index.html`:

```html
<input type="range" id="brush-size" min="2" max="20" value="8">
```

## 🐛 Troubleshooting

### Camera Not Working
- Ensure you've granted camera permissions
- Check if another app is using the camera
- Try refreshing the page
- Use HTTPS or localhost (required for getUserMedia)

### Poor Tracking Performance
- Improve lighting conditions
- Ensure your hand is clearly visible
- Try reducing background clutter
- Check the FPS counter (aim for 30+ FPS)

### Gestures Not Detected
- Keep your hand within the camera frame
- Maintain clear finger positions
- Ensure adequate distance from camera (arm's length)
- Wait for "Tracking Active" status

## 📱 Browser Compatibility

| Browser | Support |
|---------|---------|
| Chrome | ✅ Full |
| Edge | ✅ Full |
| Firefox | ✅ Full |
| Safari | ⚠️ Limited (WebRTC issues) |
| Mobile | ⚠️ Experimental |

## 🔒 Privacy

- All processing happens **locally** in your browser
- Handwriting recognition runs locally. The browser downloads MediaPipe and font assets.
- Camera feed is **not recorded or stored**
- Drawings are only saved when you explicitly download them

## 🤝 Contributing

Contributions are welcome! Feel free to:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

### Ideas for Enhancement

- [ ] Multi-hand support
- [ ] More gesture commands (undo, redo)
- [ ] Shape recognition
- [ ] Recording mode for time-lapse videos
- [ ] Mobile optimization
- [ ] Gesture training mode

## 📄 License

This project is licensed under the MIT License - feel free to use it for personal or commercial projects.

## 🙏 Acknowledgments

- [MediaPipe](https://mediapipe.dev/) by Google for hand tracking
- [Google Fonts](https://fonts.google.com/) for typography
- Inspired by air gesture interfaces and virtual drawing tools

## 📧 Contact

For questions or feedback, please open an issue in the repository.

---

**Made with ❤️ and hand gestures** ✋
