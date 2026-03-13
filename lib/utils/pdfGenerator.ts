import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { Meal, Checkup, Workout } from "@/types";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { ExportOptions } from "@/components/ExportModal";
import { ImageCache } from "./imageCache";
import { formatTo12Hour } from "./formatTime";

// Helper para convertir imagen a base64 con soporte de caché
async function loadImageAsBase64(url: string, cacheId?: string): Promise<string | null> {
  try {
    // Primero intentar obtener desde caché si hay ID
    if (cacheId) {
      const cached = await ImageCache.get(cacheId);
      if (cached && cached.data) {
        console.log(`Usando imagen cacheada para PDF: ${cacheId}`);
        return cached.data;
      }
    }

    // Si no hay caché, usar el proxy para evitar problemas de CORS
    console.log(`Cargando imagen a través del proxy: ${url}`);

    const proxyUrl = `/api/proxy-image?url=${encodeURIComponent(url)}`;
    const response = await fetch(proxyUrl);

    if (!response.ok) {
      console.error(`Error al cargar imagen: ${response.status}`);
      return null;
    }

    const blob = await response.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        console.log('Imagen convertida a base64 exitosamente');
        resolve(reader.result as string);
      };
      reader.onerror = () => {
        console.error('Error al convertir imagen a base64');
        resolve(null);
      };
      reader.readAsDataURL(blob);
    });
  } catch (error) {
    console.error("Error loading image:", error);
    return null;
  }
}

export async function generateMealsPDF(
  meals: Meal[],
  checkups: Checkup[],
  workouts: Workout[],
  options: ExportOptions
) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 20;
  let currentY = 25;

  // Header con fondo
  doc.setFillColor(16, 185, 129); // #10b981
  doc.rect(0, 0, pageWidth, 45, "F");

  doc.setFontSize(24);
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.text("PrimeMeals", pageWidth / 2, currentY, { align: "center" });

  currentY += 8;
  doc.setFontSize(11);
  doc.setFont("helvetica", "normal");
  doc.text("Reporte de Alimentación y Progreso", pageWidth / 2, currentY, {
    align: "center",
  });

  currentY += 6;
  doc.setFontSize(9);

  // Parse dates as local to avoid UTC issues
  const parseLocalDate = (dateStr: string) => {
    const [year, month, day] = dateStr.split('-').map(Number);
    return new Date(year, month - 1, day);
  };

  const startDate = parseLocalDate(options.startDate);
  const endDate = parseLocalDate(options.endDate);

  // Si es el mismo día, mostrar solo una fecha con día de la semana
  let dateRangeText;
  if (options.startDate === options.endDate) {
    const dayFormatted = format(startDate, "EEEE, d 'de' MMMM, yyyy", { locale: es });
    dateRangeText = dayFormatted.charAt(0).toUpperCase() + dayFormatted.slice(1);
  } else {
    const startDateFormatted = format(startDate, "d 'de' MMMM, yyyy", { locale: es });
    const endDateFormatted = format(endDate, "d 'de' MMMM, yyyy", { locale: es });
    dateRangeText = `${startDateFormatted} - ${endDateFormatted}`;
  }

  doc.text(dateRangeText, pageWidth / 2, currentY, {
    align: "center",
  });

  currentY = 55;

  // Meals Section
  if (options.includeMeals && meals.length > 0) {
    // Group meals by date
    const mealsByDate: { [key: string]: Meal[] } = {};
    meals.forEach((meal) => {
      if (!mealsByDate[meal.date]) {
        mealsByDate[meal.date] = [];
      }
      mealsByDate[meal.date].push(meal);
    });

    // Sort dates
    const sortedDates = Object.keys(mealsByDate).sort();

    // Section title
    doc.setFontSize(16);
    doc.setTextColor(16, 185, 129);
    doc.setFont("helvetica", "bold");
    doc.text("Comidas Registradas", margin, currentY);
    currentY += 2;

    // Line under title
    doc.setDrawColor(16, 185, 129);
    doc.setLineWidth(0.5);
    doc.line(margin, currentY, pageWidth - margin, currentY);
    currentY += 10;

    for (const date of sortedDates) {
      const dateMeals = mealsByDate[date];

      // Check if we need a new page
      if (currentY > pageHeight - 50) {
        doc.addPage();
        currentY = margin;
      }

      // Date header with background (parse as local date)
      const [year, month, day] = date.split('-').map(Number);
      const localDate = new Date(year, month - 1, day);
      const dateFormatted = format(localDate, "EEEE, d 'de' MMMM, yyyy", {
        locale: es,
      });
      const dateText = dateFormatted.charAt(0).toUpperCase() + dateFormatted.slice(1);

      doc.setFillColor(240, 240, 240);
      doc.roundedRect(margin, currentY - 5, pageWidth - 2 * margin, 10, 2, 2, "F");

      doc.setFontSize(11);
      doc.setTextColor(60, 60, 60);
      doc.setFont("helvetica", "bold");
      doc.text(dateText, margin + 3, currentY + 1);
      currentY += 12;

      for (const meal of dateMeals) {
        // Check if we need a new page (estimando espacio necesario)
        const estimatedSpace = 60; // Espacio estimado para una comida
        if (currentY > pageHeight - estimatedSpace) {
          doc.addPage();
          currentY = margin;
        }

        // Meal time and description header
        doc.setFillColor(250, 250, 250);
        doc.roundedRect(margin + 5, currentY, pageWidth - 2 * margin - 10, 7, 1, 1, "F");

        doc.setFontSize(8);
        doc.setTextColor(16, 185, 129);
        doc.setFont("helvetica", "bold");
        doc.text(`${formatTo12Hour(meal.time)}`, margin + 8, currentY + 4.5);

        // Description
        if (meal.description) {
          doc.setTextColor(60, 60, 60);
          doc.setFont("helvetica", "normal");
          doc.text(` - ${meal.description}`, margin + 23, currentY + 4.5);
        }

        currentY += 10;

        // Photo and Ingredients side by side
        const contentStartY = currentY;
        let maxContentHeight = 0;

        if (options.includePhotos && meal.photoUrl) {
          try {
            const imgData = await loadImageAsBase64(meal.photoUrl, meal.id);
            if (imgData) {
              // Container size - más pequeño para comidas
              const containerWidth = 45;
              const containerHeight = 34;

              // Check if image fits in current page
              if (currentY + containerHeight > pageHeight - 20) {
                doc.addPage();
                currentY = margin;
              }

              // Create temp image to get original dimensions for object-fit: cover
              const img = new Image();
              img.src = imgData;
              await new Promise<void>((resolve) => {
                img.onload = () => resolve();
                img.onerror = () => resolve();
                setTimeout(() => resolve(), 100); // Timeout fallback
              });

              const imgWidth = img.width || containerWidth;
              const imgHeight = img.height || containerHeight;
              const imgRatio = imgWidth / imgHeight;
              const containerRatio = containerWidth / containerHeight;

              let cropX = 0, cropY = 0, cropWidth = imgWidth, cropHeight = imgHeight;

              // Calculate crop for object-fit: cover
              if (imgRatio > containerRatio) {
                // Image is wider - crop sides
                cropWidth = imgHeight * containerRatio;
                cropX = (imgWidth - cropWidth) / 2;
              } else {
                // Image is taller - crop top/bottom
                cropHeight = imgWidth / containerRatio;
                cropY = (imgHeight - cropHeight) / 2;
              }

              // Draw container border
              doc.setDrawColor(220, 220, 220);
              doc.setLineWidth(0.5);
              doc.rect(margin + 8, currentY, containerWidth, containerHeight);

              // Add cropped image
              try {
                const canvas = document.createElement('canvas');
                canvas.width = containerWidth * 4; // Higher resolution
                canvas.height = containerHeight * 4;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                  ctx.drawImage(img, cropX, cropY, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height);
                  const croppedData = canvas.toDataURL('image/jpeg', 0.85);
                  doc.addImage(croppedData, "JPEG", margin + 8, currentY, containerWidth, containerHeight);
                } else {
                  // Fallback to simple fit
                  doc.addImage(imgData, "JPEG", margin + 8, currentY, containerWidth, containerHeight, undefined, "FAST");
                }
              } catch (imgError) {
                console.error("Error cropping image:", imgError);
                doc.addImage(imgData, "JPEG", margin + 8, currentY, containerWidth, containerHeight, undefined, "FAST");
              }

              maxContentHeight = Math.max(maxContentHeight, containerHeight);
            }
          } catch (error) {
            console.error("Error adding image to PDF:", error);
          }
        }

        // Ingredients table to the right of the image
        if (options.includeIngredients && meal.ingredients.length > 0) {
          const ingredientsData = meal.ingredients.map((ing) => [
            ing.name,
            `${ing.amount} ${ing.unit}`,
          ]);

          const tableX = margin + 8 + 45 + 5; // After image + small gap
          const tableWidth = pageWidth - tableX - margin - 5;

          autoTable(doc, {
            startY: contentStartY,
            head: [["Ingrediente", "Cantidad"]],
            body: ingredientsData,
            margin: { left: tableX, right: margin + 5 },
            tableWidth: tableWidth,
            theme: "striped",
            headStyles: {
              fillColor: [16, 185, 129],
              textColor: [255, 255, 255],
              fontSize: 7,
              fontStyle: "bold",
              cellPadding: 1.5,
            },
            bodyStyles: {
              fontSize: 6.5,
              textColor: [60, 60, 60],
              cellPadding: 1,
            },
            alternateRowStyles: {
              fillColor: [245, 245, 245],
            },
            columnStyles: {
              0: { cellWidth: tableWidth * 0.65 },
              1: { cellWidth: tableWidth * 0.35, halign: "right" },
            },
          });

          const tableFinalY = (doc as any).lastAutoTable.finalY;
          maxContentHeight = Math.max(maxContentHeight, tableFinalY - contentStartY);
        }

        currentY = contentStartY + maxContentHeight + 2;

        // Separator line
        doc.setDrawColor(230, 230, 230);
        doc.setLineWidth(0.3);
        doc.line(margin, currentY, pageWidth - margin, currentY);
        currentY += 6;
      }

      currentY += 2;
    }
  }

  // Workouts Section
  if (options.includeWorkouts && workouts.length > 0) {
    // Check if we need a new page
    if (currentY > pageHeight - 80) {
      doc.addPage();
      currentY = margin;
    }

    // Section title
    doc.setFontSize(16);
    doc.setTextColor(16, 185, 129);
    doc.setFont("helvetica", "bold");
    doc.text("Entrenamientos", margin, currentY);
    currentY += 2;

    // Line under title
    doc.setDrawColor(16, 185, 129);
    doc.setLineWidth(0.5);
    doc.line(margin, currentY, pageWidth - margin, currentY);
    currentY += 10;

    // Generate all dates in range
    const startDate = parseLocalDate(options.startDate);
    const endDate = parseLocalDate(options.endDate);
    const allDates: string[] = [];

    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const dateStr = format(d, "yyyy-MM-dd");
      allDates.push(dateStr);
    }

    // Create workout lookup map
    const workoutsByDate: { [key: string]: Workout[] } = {};
    workouts.forEach((workout) => {
      if (!workoutsByDate[workout.date]) {
        workoutsByDate[workout.date] = [];
      }
      workoutsByDate[workout.date].push(workout);
    });

    // Build table data
    const tableData = allDates.map(date => {
      const [year, month, day] = date.split('-').map(Number);
      const localDate = new Date(year, month - 1, day);
      const dateFormatted = format(localDate, "EEE d/MM", { locale: es });
      const dateText = dateFormatted.charAt(0).toUpperCase() + dateFormatted.slice(1);

      const dayWorkouts = workoutsByDate[date] || [];
      const hasWorkout = dayWorkouts.length > 0 ? "Sí" : "No";

      let workoutType = "";
      let workoutDuration = "";
      if (dayWorkouts.length > 0) {
        const types = dayWorkouts.map(w => w.type === 'strength' ? 'Fuerza' : 'Cardio');
        workoutType = types.join(', ');
        const totalDuration = dayWorkouts.reduce((sum, w) => sum + w.duration, 0);
        workoutDuration = `${totalDuration} min`;
      } else {
        workoutType = "-";
        workoutDuration = "-";
      }

      return [dateText, hasWorkout, workoutType, workoutDuration];
    });

    autoTable(doc, {
      startY: currentY,
      head: [["Fecha", "Entrenó", "Tipo", "Duración"]],
      body: tableData,
      margin: { left: margin, right: margin },
      theme: "striped",
      headStyles: {
        fillColor: [16, 185, 129],
        textColor: [255, 255, 255],
        fontSize: 9,
        fontStyle: "bold",
        cellPadding: 3,
      },
      bodyStyles: {
        fontSize: 8,
        textColor: [60, 60, 60],
        cellPadding: 2.5,
      },
      alternateRowStyles: {
        fillColor: [245, 245, 245],
      },
      columnStyles: {
        0: { cellWidth: 35, halign: "left" },
        1: { cellWidth: 25, halign: "center", fontStyle: "bold" },
        2: { cellWidth: 50, halign: "left" },
        3: { cellWidth: 30, halign: "center" },
      },
    });

    currentY = (doc as any).lastAutoTable.finalY + 15;
  }

  // Checkups Section
  if (options.includeCheckups && checkups.length > 0) {
    // Check if we need a new page
    if (currentY > pageHeight - 120) {
      doc.addPage();
      currentY = margin;
    }

    // Section title
    doc.setFontSize(16);
    doc.setTextColor(16, 185, 129);
    doc.setFont("helvetica", "bold");
    doc.text("Checkups de Progreso", margin, currentY);
    currentY += 2;

    // Line under title
    doc.setDrawColor(16, 185, 129);
    doc.setLineWidth(0.5);
    doc.line(margin, currentY, pageWidth - margin, currentY);
    currentY += 12;

    for (const checkup of checkups) {
      // Check if we need a new page
      if (currentY > pageHeight - 100) {
        doc.addPage();
        currentY = margin;
      }

      // Date header with background (parse as local date)
      const [year, month, day] = checkup.date.split('-').map(Number);
      const localDate = new Date(year, month - 1, day);
      const checkupDateFormatted = format(localDate, "EEEE, d 'de' MMMM, yyyy", {
        locale: es,
      });
      const dateText = checkupDateFormatted.charAt(0).toUpperCase() + checkupDateFormatted.slice(1);

      doc.setFillColor(240, 240, 240);
      doc.roundedRect(margin, currentY - 5, pageWidth - 2 * margin, 10, 2, 2, "F");

      doc.setFontSize(11);
      doc.setTextColor(60, 60, 60);
      doc.setFont("helvetica", "bold");
      doc.text(dateText, margin + 3, currentY + 1);
      currentY += 12;

      // Measurements table
      const measurementsData = [
        ["Peso", `${checkup.weight} kg`],
        ["Cintura", `${checkup.waist} cm`],
        ["Cuello", `${checkup.neck} cm`],
      ];

      autoTable(doc, {
        startY: currentY,
        body: measurementsData,
        margin: { left: margin + 5, right: margin + 5 },
        theme: "striped",
        headStyles: {
          fillColor: [16, 185, 129],
        },
        bodyStyles: {
          fontSize: 10,
          textColor: [60, 60, 60],
        },
        alternateRowStyles: {
          fillColor: [250, 250, 250],
        },
        columnStyles: {
          0: {
            cellWidth: 70,
            fontStyle: "bold",
            textColor: [16, 185, 129],
          },
          1: {
            cellWidth: 70,
            halign: "center",
          },
        },
      });

      currentY = (doc as any).lastAutoTable.finalY + 8;

      // Notes
      if (checkup.notes) {
        doc.setFillColor(250, 250, 250);
        const notesHeight = Math.ceil(checkup.notes.length / 80) * 6 + 8;

        // Check if notes fit in current page
        if (currentY + notesHeight > pageHeight - 20) {
          doc.addPage();
          currentY = margin;
        }

        doc.roundedRect(margin + 5, currentY - 2, pageWidth - 2 * margin - 10, notesHeight, 2, 2, "F");

        doc.setFontSize(8);
        doc.setTextColor(80, 80, 80);
        doc.setFont("helvetica", "bold");
        doc.text("Notas:", margin + 8, currentY + 3);

        doc.setFont("helvetica", "normal");
        const splitNotes = doc.splitTextToSize(checkup.notes, pageWidth - 2 * margin - 20);
        doc.text(splitNotes, margin + 8, currentY + 8);
        currentY += notesHeight + 5;
      }

      // Photos
      if (options.includePhotos && checkup.photos.length > 0) {
        doc.setFontSize(9);
        doc.setTextColor(80, 80, 80);
        doc.setFont("helvetica", "bold");
        doc.text("Fotos de progreso:", margin + 5, currentY);
        currentY += 6;

        const photosPerRow = 2;
        const photoWidth = 60;  // Misma proporción que las de comidas
        const photoHeight = 45; // Misma proporción 4:3
        const photoSpacing = 10; // Más espacio entre fotos

        // Calcular cuántas filas necesitamos
        const totalPhotos = Math.min(checkup.photos.length, 4);
        const totalRows = Math.ceil(totalPhotos / photosPerRow);
        const totalHeight = totalRows * (photoHeight + photoSpacing) - photoSpacing;

        // Check if all photos fit in current page
        if (currentY + totalHeight > pageHeight - 20) {
          doc.addPage();
          currentY = margin;
        }

        for (let i = 0; i < totalPhotos; i++) {
          const col = i % photosPerRow;
          const row = Math.floor(i / photosPerRow);
          const x = margin + 8 + col * (photoWidth + photoSpacing);
          const y = currentY + row * (photoHeight + photoSpacing);

          try {
            const photoId = `${checkup.id}-photo-${i}`;
            const imgData = await loadImageAsBase64(checkup.photos[i], photoId);
            if (imgData) {
              // Draw container border
              doc.setDrawColor(220, 220, 220);
              doc.setLineWidth(0.5);
              doc.rect(x, y, photoWidth, photoHeight);

              // Create temp image for object-fit: cover
              const img = new Image();
              img.src = imgData;
              await new Promise<void>((resolve) => {
                img.onload = () => resolve();
                img.onerror = () => resolve();
                setTimeout(() => resolve(), 100); // Timeout fallback
              });

              const imgWidth = img.width || photoWidth;
              const imgHeight = img.height || photoHeight;
              const imgRatio = imgWidth / imgHeight;
              const containerRatio = photoWidth / photoHeight;

              let cropX = 0, cropY = 0, cropWidth = imgWidth, cropHeight = imgHeight;

              // Calculate crop for object-fit: cover
              if (imgRatio > containerRatio) {
                // Image is wider - crop sides
                cropWidth = imgHeight * containerRatio;
                cropX = (imgWidth - cropWidth) / 2;
              } else {
                // Image is taller - crop top/bottom
                cropHeight = imgWidth / containerRatio;
                cropY = (imgHeight - cropHeight) / 2;
              }

              // Add cropped image
              try {
                const canvas = document.createElement('canvas');
                canvas.width = photoWidth * 4; // Higher resolution
                canvas.height = photoHeight * 4;
                const ctx = canvas.getContext('2d');
                if (ctx) {
                  ctx.drawImage(img, cropX, cropY, cropWidth, cropHeight, 0, 0, canvas.width, canvas.height);
                  const croppedData = canvas.toDataURL('image/jpeg', 0.85);
                  doc.addImage(croppedData, "JPEG", x, y, photoWidth, photoHeight);
                } else {
                  // Fallback
                  doc.addImage(imgData, "JPEG", x, y, photoWidth, photoHeight, undefined, "FAST");
                }
              } catch (imgError) {
                console.error("Error cropping checkup image:", imgError);
                doc.addImage(imgData, "JPEG", x, y, photoWidth, photoHeight, undefined, "FAST");
              }
            } else {
              // Placeholder si no se pudo cargar
              doc.setFillColor(245, 245, 245);
              doc.rect(x, y, photoWidth, photoHeight, "F");
              doc.setDrawColor(220, 220, 220);
              doc.setLineWidth(0.5);
              doc.rect(x, y, photoWidth, photoHeight);
              doc.setFontSize(7);
              doc.setTextColor(150, 150, 150);
              doc.setFont("helvetica", "italic");
              doc.text("[No disponible]", x + photoWidth / 2, y + photoHeight / 2, { align: "center" });
            }
          } catch (error) {
            console.error("Error adding checkup photo to PDF:", error);
          }
        }

        // Actualizar currentY después de todas las fotos
        currentY += totalHeight + 8;
      }

      // Separator line
      doc.setDrawColor(230, 230, 230);
      doc.setLineWidth(0.3);
      doc.line(margin, currentY, pageWidth - margin, currentY);
      currentY += 12;
    }
  }

  // Footer on all pages
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);

    // Footer line
    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(0.3);
    doc.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);

    // Page number
    doc.setFontSize(8);
    doc.setTextColor(120, 120, 120);
    doc.setFont("helvetica", "normal");
    doc.text(
      `Página ${i} de ${totalPages}`,
      pageWidth - margin,
      pageHeight - 8,
      { align: "right" }
    );

    // Generation date
    const now = new Date();
    const dateStr = format(now, "d/MM/yyyy", { locale: es });
    const timeStr = formatTo12Hour(format(now, "HH:mm"));
    doc.text(
      `Generado: ${dateStr} ${timeStr}`,
      margin,
      pageHeight - 8,
      { align: "left" }
    );

    // PrimeMeals watermark
    doc.setTextColor(200, 200, 200);
    doc.setFontSize(7);
    doc.text("PrimeMeals", pageWidth / 2, pageHeight - 8, { align: "center" });
  }

  // Save PDF
  const filename = `PrimeMeals_${options.startDate}_${options.endDate}.pdf`;
  doc.save(filename);
}
