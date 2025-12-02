// Full revised React component including:
// - Horizontal scroll
// - Zoom animations
// - Resizing logic adapting to week/month zoom levels
// NOTE: This replaces the entire component.

import React, { useState, useRef, useEffect } from "react";
import { motion } from "framer-motion";

// --- CONFIG ---
const COLORS = {
  primary: "#173395",
  secondary: "#95baff",
  accent: "#ff89bc",
  done: "#f1ece3",
  support: "#d2e1ff",
};

const ZOOM_LEVELS = {
  day: 40, // px per day
  week: 20, // px per day (converted from week scale)
  month: 8, // px per day (converted from month scale)
  quarter: 2, // px per day
};

function dateRange(start, end) {
  const arr = [];
  const d = new Date(start);
  while (d <= end) {
    arr.push(new Date(d));
    d.setDate(d.getDate() + 1);
  }
  return arr;
}

const Timeline = () => {
  const [items, setItems] = useState([]);
  const [zoom, setZoom] = useState("week");
  const containerRef = useRef();
  const [timelineStart] = useState(new Date(2025, 0, 1));
  const [timelineEnd] = useState(new Date(2025, 11, 31));

  const days = dateRange(timelineStart, timelineEnd);

  const pxPerDay = ZOOM_LEVELS[zoom];

  const addItem = () => {
    const today = new Date(2025, 5, 1);
    setItems((prev) => [
      ...prev,
      {
        id: crypto.randomUUID(),
        title: "Nieuw item",
        start: today,
        end: new Date(today.getTime() + 86400000),
        completed: false,
        color: COLORS.secondary,
        topOffset: 0,
      },
    ]);
  };

  const updateItem = (id, updated) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...updated } : item)));
  };

  const calculateLeft = (date) => {
    const diff = (date - timelineStart) / 86400000;
    return diff * pxPerDay;
  };

  const calculateWidth = (start, end) => {
    const days = Math.max(1, (end - start) / 86400000 + 1);

    // adapt width by zoom
    return days * pxPerDay;
  };

  // --- Drag operations ---
  const startDrag = (e, item) => {
    e.preventDefault();
    const startX = e.clientX;
    const originalLeft = calculateLeft(item.start);

    const onMove = (ev) => {
      const delta = ev.clientX - startX;
      const newLeft = originalLeft + delta;
      const newDaysOffset = Math.round(newLeft / pxPerDay);

      const newStart = new Date(timelineStart.getTime() + newDaysOffset * 86400000);
      const duration = (item.end - item.start) / 86400000;
      const newEnd = new Date(newStart.getTime() + duration * 86400000);

      updateItem(item.id, { start: newStart, end: newEnd });
    };

    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  // --- Resize operations ---
  const startResize = (e, item, direction) => {
    e.preventDefault();
    const startX = e.clientX;
    const originalStart = new Date(item.start);
    const originalEnd = new Date(item.end);

    const onMove = (ev) => {
      const delta = ev.clientX - startX;
      const dayDelta = Math.round(delta / pxPerDay);

      if (direction === "left") {
        const newStart = new Date(originalStart);
        newStart.setDate(newStart.getDate() + dayDelta);
        if (newStart <= originalEnd)
          updateItem(item.id, { start: newStart });
      } else {
        const newEnd = new Date(originalEnd);
        newEnd.setDate(newEnd.getDate() + dayDelta);
        if (newEnd >= originalStart)
          updateItem(item.id, { end: newEnd });
      }
    };

    const onUp = () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
    };

    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
  };

  return (
    <div className="w-full h-full flex flex-col gap-4 p-4">
      <div className="flex gap-4 items-center">
        <button className="px-4 py-2 bg-[#173395] text-white rounded-xl" onClick={addItem}>Nieuw item</button>

        <select
          value={zoom}
          onChange={(e) => setZoom(e.target.value)}
          className="px-2 py-1 border rounded"
        >
          <option value="day">Dag</option>
          <option value="week">Week</option>
          <option value="month">Maand</option>
          <option value="quarter">Kwartaal</option>
        </select>
      </div>

      <motion.div
        ref={containerRef}
        className="relative overflow-x-auto overflow-y-visible border p-4 rounded-xl bg-white shadow-inner"
        animate={{ scale: [0.98, 1] }}
        transition={{ duration: 0.4 }}
      >
        <div
          className="relative h-[600px]"
          style={{ width: days.length * pxPerDay }}
        >
          {/* Grid */}
          {days.map((d, idx) => (
            <div
              key={idx}
              className="absolute top-0 h-full border-r border-gray-200 text-xs text-gray-500 flex justify-center"
              style={{ left: idx * pxPerDay, width: pxPerDay }}
            >
              {zoom !== "quarter" && d.getDate()}
            </div>
          ))}

          {/* Items */}
          {items.map((item, i) => (
            <div
              key={item.id}
              className="absolute rounded-xl shadow-md"
              style={{
                left: calculateLeft(item.start),
                width: calculateWidth(item.start, item.end),
                top: 60 + i * 60,
                background: item.completed ? COLORS.done : item.color,
              }}
            >
              {/* Drag handle */}
              <div
                className="w-full h-full p-2 cursor-grab"
                onMouseDown={(e) => startDrag(e, item)}
              >
                <strong>{item.title}</strong>
                <div className="flex items-center gap-2 mt-1">
                  <input
                    type="checkbox"
                    checked={item.completed}
                    onChange={(e) => updateItem(item.id, { completed: e.target.checked })}
                  />
                  <span className="text-xs">Voltooid</span>
                </div>
              </div>

              {/* Resize left */}
              <div
                className="absolute left-0 top-0 w-2 h-full cursor-ew-resize bg-black/10"
                onMouseDown={(e) => startResize(e, item, "left")}
              />

              {/* Resize right */}
              <div
                className="absolute right-0 top-0 w-2 h-full cursor-ew-resize bg-black/10"
                onMouseDown={(e) => startResize(e, item, "right")}
              />
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
};

export default Timeline;
