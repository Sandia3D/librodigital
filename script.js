// El código JavaScript permanece igual que en tu versión original
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");

let painting = false;
let mode = "draw"; // draw | erase | text | move

// Datos
let texts = [];
let strokes = [];
let selectedText = null;
let selectedStroke = null;
let currentStroke = null;

// Variables para mover y redimensionar
let dragStart = null;
let resizeHandle = null;
let isResizing = false;
let isMoving = false;

// Función para cambiar modo y desmarcar selección si se sale de move
function setMode(newMode) {
  // Remover clase active de todos los botones
  document.querySelectorAll('button').forEach(btn => btn.classList.remove('active-mode'));
  
  // Agregar clase active al botón correspondiente
  if (newMode === 'draw') document.getElementById('drawBtn').classList.add('active-mode');
  else if (newMode === 'erase') document.getElementById('eraseBtn').classList.add('active-mode');
  else if (newMode === 'text') document.getElementById('textBtn').classList.add('active-mode');
  else if (newMode === 'move') document.getElementById('moveBtn').classList.add('active-mode');
  
  mode = newMode;
  
  // Si se sale del modo move, desmarcar selecciones
  if (mode !== "move") {
    selectedText = null;
    selectedStroke = null;
  }
  
  redraw();
  
  // Cambiar cursor según el modo
  if (mode === 'move') {
    canvas.style.cursor = 'default';
  } else if (mode === 'text') {
    canvas.style.cursor = 'text';
  } else {
    canvas.style.cursor = 'crosshair';
  }
}

// 🎨 Dibujo y borrado
function startPosition(e) {
  const x = e.offsetX;
  const y = e.offsetY;
  
  if (mode === "draw") {
    painting = true;
    currentStroke = {
      points: [{ x, y }],
      color: document.getElementById("colorPicker").value,
      size: document.getElementById("sizePicker").value
    };
    strokes.push(currentStroke);
    draw(e); // Dibujar el primer punto
  } else if (mode === "erase") {
    painting = true;
    eraseAt(x, y);
  } else if (mode === "move") {
    // Verificar si se está clickeando en un handle de redimensión
    const handle = getResizeHandle(x, y);
    if (handle) {
      resizeHandle = handle;
      isResizing = true;
      dragStart = { x, y };
      return;
    }
    
    // Verificar si se hace clic en el centro para mover
    if (isInMoveArea(x, y)) {
      isMoving = true;
      dragStart = { x, y };
      return;
    }
    
    // Si no es un handle ni el área central, proceder con selección normal
    selectedText = getTextAt(x, y);
    if (!selectedText) {
      selectedStroke = getStrokeAt(x, y);
    } else {
      selectedStroke = null;
    }

    redraw();
  }
}

function endPosition() {
  painting = false;
  currentStroke = null;
  dragStart = null;
  resizeHandle = null;
  isResizing = false;
  isMoving = false;
}

function draw(e) {
  if (!painting) return;
  
  const x = e.offsetX;
  const y = e.offsetY;
  
  if (mode === "draw") {
    const point = { x, y };
    currentStroke.points.push(point);
    
    // Dibujar en tiempo real
    ctx.beginPath();
    ctx.lineWidth = currentStroke.size;
    ctx.strokeStyle = currentStroke.color;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    
    const points = currentStroke.points;
    if (points.length >= 2) {
      ctx.moveTo(points[points.length - 2].x, points[points.length - 2].y);
      ctx.lineTo(x, y);
      ctx.stroke();
    }
  } else if (mode === "erase" && painting) {
    eraseAt(x, y);
  }
}

// 🧽 Función de borrado
function eraseAt(x, y) {
  const eraserSize = parseInt(document.getElementById("eraserSizePicker").value);
  
  // Borrar trazos
  strokes = strokes.filter(stroke => {
    stroke.points = stroke.points.filter(point => {
      const distance = Math.sqrt((point.x - x) ** 2 + (point.y - y) ** 2);
      return distance > eraserSize;
    });
    return stroke.points.length > 0;
  });
  
  // Borrar textos
  texts = texts.filter(text => {
    const distance = Math.sqrt((text.x - x) ** 2 + (text.y - y) ** 2);
    return distance > eraserSize;
  });
  
  redraw();
}

// 📝 Selección o creación de texto
canvas.addEventListener("click", (e) => {
  const x = e.offsetX;
  const y = e.offsetY;

  if (mode === "text") {
    let clickedOnText = getTextAt(x, y);

    if (clickedOnText) {
      selectedText = clickedOnText;
      selectedStroke = null;
    } else {
      const textValue = prompt("Escribe tu texto:");
      if (textValue) {
        texts.push({
          text: textValue,
          x: x,
          y: y,
          fontSize: 20,
          color: document.getElementById("colorPicker").value
        });
      }
    }
    redraw();
  }
});

// 🔄 Redibujar todo
function redraw() {
  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Dibujar trazos
  strokes.forEach((s) => {
    ctx.beginPath();
    ctx.lineWidth = s.size;
    ctx.strokeStyle = s.color;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let i = 0; i < s.points.length; i++) {
      const p = s.points[i];
      if (i === 0) ctx.moveTo(p.x, p.y);
      else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();

    // Dibujar borde de selección con handles de redimensión
    if (s === selectedStroke) {
      drawStrokeSelection(s);
    }
  });

  // Dibujar textos
  texts.forEach((t) => {
    ctx.fillStyle = t.color;
    ctx.font = `${t.fontSize}px Arial`;
    ctx.fillText(t.text, t.x, t.y);
    
    // Dibujar borde de selección con handles de redimensión
    if (t === selectedText) {
      drawTextSelection(t);
    }
  });
}

// Dibujar selección de trazo con handles
function drawStrokeSelection(stroke) {
  const xs = stroke.points.map(p => p.x);
  const ys = stroke.points.map(p => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  
  // Rectángulo de selección
  ctx.strokeStyle = "#4dabf7";
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 5]);
  ctx.strokeRect(minX-10, minY-10, (maxX-minX)+20, (maxY-minY)+20);
  ctx.setLineDash([]);
  
  // Handles de redimensión
  drawResizeHandles(minX-10, minY-10, (maxX-minX)+20, (maxY-minY)+20);
  
  // Área central para mover
  drawMoveHandle(minX-10 + (maxX-minX+20)/2, minY-10 + (maxY-minY+20)/2);
}

// Dibujar selección de texto con handles
function drawTextSelection(text) {
  ctx.font = `${text.fontSize}px Arial`;
  const width = ctx.measureText(text.text).width;
  
  // Rectángulo de selección
  ctx.strokeStyle = "#4dabf7";
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 5]);
  ctx.strokeRect(text.x-5, text.y - text.fontSize-5, width+10, text.fontSize+10);
  ctx.setLineDash([]);
  
  // Handles de redimensión
  drawResizeHandles(text.x-5, text.y - text.fontSize-5, width+10, text.fontSize+10);
  
  // Área central para mover
  drawMoveHandle(text.x-5 + (width+10)/2, text.y - text.fontSize-5 + (text.fontSize+10)/2);
}

// Dibujar handles de redimensión
function drawResizeHandles(x, y, w, h) {
  const handleSize = 8;
  ctx.fillStyle = "#4dabf7";
  
  // Esquinas
  ctx.fillRect(x - handleSize/2, y - handleSize/2, handleSize, handleSize); // top-left
  ctx.fillRect(x + w - handleSize/2, y - handleSize/2, handleSize, handleSize); // top-right
  ctx.fillRect(x - handleSize/2, y + h - handleSize/2, handleSize, handleSize); // bottom-left
  ctx.fillRect(x + w - handleSize/2, y + h - handleSize/2, handleSize, handleSize); // bottom-right
  
  // Centros de los lados (solo si el elemento es lo suficientemente grande)
  if (w > 50 && h > 50) {
    ctx.fillRect(x + w/2 - handleSize/2, y - handleSize/2, handleSize, handleSize); // top-center
    ctx.fillRect(x + w/2 - handleSize/2, y + h - handleSize/2, handleSize, handleSize); // bottom-center
    ctx.fillRect(x - handleSize/2, y + h/2 - handleSize/2, handleSize, handleSize); // left-center
    ctx.fillRect(x + w - handleSize/2, y + h/2 - handleSize/2, handleSize, handleSize); // right-center
  }
}

// Dibujar área central para mover
function drawMoveHandle(x, y) {
  ctx.fillStyle = "#4dabf7";
  ctx.beginPath();
  ctx.arc(x, y, 6, 0, Math.PI * 2);
  ctx.fill();
}

// Detectar en qué handle se está clickeando
function getResizeHandle(x, y) {
  const handleSize = 8;
  let element = null;
  let bounds = null;
  
  if (selectedText) {
    ctx.font = `${selectedText.fontSize}px Arial`;
    const width = ctx.measureText(selectedText.text).width;
    bounds = {
      x: selectedText.x - 5,
      y: selectedText.y - selectedText.fontSize - 5,
      w: width + 10,
      h: selectedText.fontSize + 10
    };
    element = { type: 'text', obj: selectedText };
  } else if (selectedStroke) {
    const xs = selectedStroke.points.map(p => p.x);
    const ys = selectedStroke.points.map(p => p.y);
    bounds = {
      x: Math.min(...xs) - 10,
      y: Math.min(...ys) - 10,
      w: Math.max(...xs) - Math.min(...xs) + 20,
      h: Math.max(...ys) - Math.min(...ys) + 20
    };
    element = { type: 'stroke', obj: selectedStroke };
  } else {
    return null;
  }
  
  // Verificar handles de las esquinas
  const handles = [
    { name: 'tl', x: bounds.x, y: bounds.y },
    { name: 'tr', x: bounds.x + bounds.w, y: bounds.y },
    { name: 'bl', x: bounds.x, y: bounds.y + bounds.h },
    { name: 'br', x: bounds.x + bounds.w, y: bounds.y + bounds.h }
  ];
  
  // Verificar handles de los lados (solo si el elemento es lo suficientemente grande)
  if (bounds.w > 50 && bounds.h > 50) {
    handles.push(
      { name: 'tc', x: bounds.x + bounds.w/2, y: bounds.y },
      { name: 'bc', x: bounds.x + bounds.w/2, y: bounds.y + bounds.h },
      { name: 'lc', x: bounds.x, y: bounds.y + bounds.h/2 },
      { name: 'rc', x: bounds.x + bounds.w, y: bounds.y + bounds.h/2 }
    );
  }
  
  for (let handle of handles) {
    if (Math.abs(x - handle.x) <= handleSize && Math.abs(y - handle.y) <= handleSize) {
      return { ...handle, element };
    }
  }
  
  return null;
}

// Verificar si el clic está en el área central para mover
function isInMoveArea(x, y) {
  if (!selectedText && !selectedStroke) return false;
  
  let bounds = null;
  
  if (selectedText) {
    ctx.font = `${selectedText.fontSize}px Arial`;
    const width = ctx.measureText(selectedText.text).width;
    bounds = {
      x: selectedText.x - 5,
      y: selectedText.y - selectedText.fontSize - 5,
      w: width + 10,
      h: selectedText.fontSize + 10
    };
  } else if (selectedStroke) {
    const xs = selectedStroke.points.map(p => p.x);
    const ys = selectedStroke.points.map(p => p.y);
    bounds = {
      x: Math.min(...xs) - 10,
      y: Math.min(...ys) - 10,
      w: Math.max(...xs) - Math.min(...xs) + 20,
      h: Math.max(...ys) - Math.min(...ys) + 20
    };
  }
  
  // El área central es un círculo en el centro del bounding box
  const centerX = bounds.x + bounds.w/2;
  const centerY = bounds.y + bounds.h/2;
  const distance = Math.sqrt((x - centerX) ** 2 + (y - centerY) ** 2);
  
  return distance <= 10; // Radio del círculo central
}

// 🚚 Mover y redimensionar elementos
canvas.addEventListener("mousemove", (e) => {
  const x = e.offsetX;
  const y = e.offsetY;
  
  // Cambiar cursor según la posición (solo en modo mover)
  if (mode === "move") {
    const handle = getResizeHandle(x, y);
    if (handle) {
      setCursorForHandle(handle.name);
    } else if (isInMoveArea(x, y)) {
      canvas.style.cursor = 'move';
    } else {
      canvas.style.cursor = 'default';
    }
  }
  
  if (mode === "move" && dragStart) {
    if (isResizing && resizeHandle) {
      // Lógica de redimensionamiento
      handleResize(x, y);
    } else if (isMoving) {
      // Lógica de movimiento
      const dx = x - dragStart.x;
      const dy = y - dragStart.y;

      if (selectedText) {
        selectedText.x += dx;
        selectedText.y += dy;
      }
      if (selectedStroke) {
        selectedStroke.points.forEach(p => {
          p.x += dx;
          p.y += dy;
        });
      }
      dragStart = { x, y };
    }
    redraw();
  }
  
  // Dibujar en tiempo real
  draw(e);
});

// Manejar redimensionamiento
function handleResize(x, y) {
  const dx = x - dragStart.x;
  const dy = y - dragStart.y;
  
  if (resizeHandle.element.type === 'text') {
    const text = resizeHandle.element.obj;
    
    // Para texto, cambiar el tamaño de fuente según la dirección del resize
    if (resizeHandle.name.includes('r') || resizeHandle.name.includes('b')) {
      const scaleFactor = 1 + (dx + dy) / 100;
      text.fontSize = Math.max(8, Math.min(100, text.fontSize * scaleFactor));
    } else if (resizeHandle.name.includes('l') || resizeHandle.name.includes('t')) {
      const scaleFactor = 1 - (dx + dy) / 100;
      text.fontSize = Math.max(8, Math.min(100, text.fontSize * scaleFactor));
    }
    
  } else if (resizeHandle.element.type === 'stroke') {
    const stroke = resizeHandle.element.obj;
    
    // Calcular el centro del trazo
    const xs = stroke.points.map(p => p.x);
    const ys = stroke.points.map(p => p.y);
    const centerX = (Math.min(...xs) + Math.max(...xs)) / 2;
    const centerY = (Math.min(...ys) + Math.max(...ys)) / 2;
    
    // Determinar la dirección del resize y aplicar transformación
    let scaleX = 1;
    let scaleY = 1;
    
    if (resizeHandle.name.includes('r')) scaleX = 1 + dx / 100;
    if (resizeHandle.name.includes('l')) scaleX = 1 - dx / 100;
    if (resizeHandle.name.includes('b')) scaleY = 1 + dy / 100;
    if (resizeHandle.name.includes('t')) scaleY = 1 - dy / 100;
    
    // Aplicar escala desde el centro
    stroke.points.forEach(p => {
      const relX = p.x - centerX;
      const relY = p.y - centerY;
      p.x = centerX + relX * scaleX;
      p.y = centerY + relY * scaleY;
    });
  }
  
  dragStart = { x, y };
}

// Establecer cursor apropiado para cada handle
function setCursorForHandle(handleName) {
  const cursors = {
    'tl': 'nw-resize',
    'tr': 'ne-resize',
    'bl': 'sw-resize',
    'br': 'se-resize',
    'tc': 'n-resize',
    'bc': 's-resize',
    'lc': 'w-resize',
    'rc': 'e-resize'
  };
  canvas.style.cursor = cursors[handleName] || 'default';
}

// 🔎 Detectar si clic es sobre un texto
function getTextAt(x, y) {
  for (let t of texts) {
    ctx.font = `${t.fontSize}px Arial`;
    const width = ctx.measureText(t.text).width;
    const height = t.fontSize;
    if (x >= t.x && x <= t.x + width && y <= t.y && y >= t.y - height) {
      return t;
    }
  }
  return null;
}

// 🔎 Detectar si clic es sobre un trazo
function getStrokeAt(x, y) {
  for (let s of strokes) {
    for (let i = 0; i < s.points.length - 1; i++) {
      const p1 = s.points[i];
      const p2 = s.points[i + 1];
      
      // Calcular distancia desde el punto a la línea
      const distance = pointToLineDistance(x, y, p1.x, p1.y, p2.x, p2.y);
      if (distance < 10) {
        return s;
      }
    }
  }
  return null;
}

// Calcular distancia desde un punto a una línea
function pointToLineDistance(px, py, x1, y1, x2, y2) {
  const A = px - x1;
  const B = py - y1;
  const C = x2 - x1;
  const D = y2 - y1;

  const dot = A * C + B * D;
  const len_sq = C * C + D * D;
  let param = -1;
  if (len_sq !== 0) param = dot / len_sq;

  let xx, yy;

  if (param < 0) {
    xx = x1;
    yy = y1;
  } else if (param > 1) {
    xx = x2;
    yy = y2;
  } else {
    xx = x1 + param * C;
    yy = y1 + param * D;
  }

  const dx = px - xx;
  const dy = py - yy;
  return Math.sqrt(dx * dx + dy * dy);
}

// 🔠 Cambiar tamaño del texto
function increaseFont() {
  if (selectedText) {
    selectedText.fontSize += 2;
    redraw();
  }
}
function decreaseFont() {
  if (selectedText && selectedText.fontSize > 6) {
    selectedText.fontSize -= 2;
    redraw();
  }
}

// 🎨 Cambiar color
document.getElementById("colorPicker").addEventListener("input", (e) => {
  if (selectedText) selectedText.color = e.target.value;
  if (selectedStroke) selectedStroke.color = e.target.value;
  redraw();
});

// 🧹 Limpiar
function clearCanvas() {
  if (confirm("¿Estás seguro de que quieres limpiar todo el lienzo?")) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    texts = [];
    strokes = [];
    selectedText = null;
    selectedStroke = null;
  }
}

// Eventos de dibujo
canvas.addEventListener("mousedown", startPosition);
canvas.addEventListener("mouseup", endPosition);
canvas.addEventListener("mousemove", draw);

// Inicializar
redraw();