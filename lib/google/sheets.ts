import { google } from "googleapis";
import { Meal, ProfileData, Checkup, Workout } from "@/types";

const SPREADSHEET_NAME = process.env.SPREADSHEET_NAME || "PrimeMeals";

export class SheetsService {
  private sheets;
  private auth;
  private drive;

  constructor(accessToken: string) {
    this.auth = new google.auth.OAuth2();
    this.auth.setCredentials({ access_token: accessToken });
    this.sheets = google.sheets({ version: "v4", auth: this.auth });
    this.drive = google.drive({ version: "v3", auth: this.auth });
  }

  // Get or create the main PrimeMeals folder
  private async getOrCreateMainFolder(): Promise<string> {
    const folderName = "PrimeMeals";

    // Search for existing main folder
    const response = await this.drive.files.list({
      q: `name='${folderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
      fields: "files(id, name)",
      spaces: "drive",
    });

    if (response.data.files && response.data.files.length > 0) {
      return response.data.files[0].id!;
    }

    // Create new main folder
    const folder = await this.drive.files.create({
      requestBody: {
        name: folderName,
        mimeType: "application/vnd.google-apps.folder",
      },
      fields: "id",
    });

    return folder.data.id!;
  }

  async getOrCreateSpreadsheet(): Promise<string> {
    const mainFolderId = await this.getOrCreateMainFolder();

    // Search for existing spreadsheet inside PrimeMeals folder
    const response = await this.drive.files.list({
      q: `name='${SPREADSHEET_NAME}' and '${mainFolderId}' in parents and mimeType='application/vnd.google-apps.spreadsheet' and trashed=false`,
      fields: "files(id, name, createdTime)",
      spaces: "drive",
      orderBy: "createdTime desc", // Get most recent first
    });

    if (response.data.files && response.data.files.length > 0) {
      // If there are duplicates, use the most recent one and delete old ones
      if (response.data.files.length > 1) {
        console.log(`Found ${response.data.files.length} spreadsheets, cleaning up duplicates...`);
        for (let i = 1; i < response.data.files.length; i++) {
          try {
            await this.drive.files.delete({ fileId: response.data.files[i].id! });
            console.log(`Deleted duplicate spreadsheet: ${response.data.files[i].id}`);
          } catch (error) {
            console.error(`Error deleting duplicate:`, error);
          }
        }
      }
      return response.data.files[0].id!;
    }

    // Create new spreadsheet
    const spreadsheet = await this.sheets.spreadsheets.create({
      requestBody: {
        properties: {
          title: SPREADSHEET_NAME,
        },
        sheets: [
          { properties: { title: "Meals" } },
          { properties: { title: "Profile" } },
          { properties: { title: "Checkups" } },
          { properties: { title: "Workouts" } },
        ],
      },
    });

    const spreadsheetId = spreadsheet.data.spreadsheetId!;

    // Move spreadsheet to PrimeMeals folder
    await this.drive.files.update({
      fileId: spreadsheetId,
      addParents: mainFolderId,
      fields: "id, parents",
    });

    // Initialize headers
    await this.initializeHeaders(spreadsheetId);

    return spreadsheetId;
  }

  async getOrCreateSheet(spreadsheetId: string, sheetName: string): Promise<void> {
    const spreadsheet = await this.sheets.spreadsheets.get({
      spreadsheetId,
    });

    const sheetExists = spreadsheet.data.sheets?.some(
      (sheet) => sheet.properties?.title === sheetName
    );

    if (!sheetExists) {
      await this.sheets.spreadsheets.batchUpdate({
        spreadsheetId,
        requestBody: {
          requests: [
            {
              addSheet: {
                properties: {
                  title: sheetName,
                },
              },
            },
          ],
        },
      });

      // Initialize headers for the new sheet
      if (sheetName === "Workouts") {
        const workoutsHeaders = [
          ["ID", "Date", "Time", "Type", "Duration", "Intensity", "Description", "Photo URL", "Calories", "Notes"],
        ];
        await this.sheets.spreadsheets.values.update({
          spreadsheetId,
          range: `${sheetName}!A1:J1`,
          valueInputOption: "RAW",
          requestBody: {
            values: workoutsHeaders,
          },
        });
      }
    }
  }

  async getSheetId(spreadsheetId: string, sheetName: string): Promise<number> {
    const spreadsheet = await this.sheets.spreadsheets.get({
      spreadsheetId,
    });

    const sheet = spreadsheet.data.sheets?.find(
      (s) => s.properties?.title === sheetName
    );

    if (!sheet?.properties?.sheetId) {
      throw new Error(`Sheet "${sheetName}" not found`);
    }

    return sheet.properties.sheetId;
  }

  private async initializeHeaders(spreadsheetId: string) {
    const mealsHeaders = [
      ["ID", "Date", "Time", "Photo URL", "Description", "Ingredients"],
    ];
    const profileHeaders = [
      ["Sex", "Workouts/Week", "Height (cm)", "Current Weight (kg)", "Goal", "Photo URL"],
    ];
    const checkupsHeaders = [
      ["ID", "Date", "Weight (kg)", "Waist (cm)", "Neck (cm)", "Photos", "Notes"],
    ];
    const workoutsHeaders = [
      ["ID", "Date", "Time", "Type", "Duration", "Intensity", "Description", "Photo URL", "Calories", "Notes"],
    ];

    await this.sheets.spreadsheets.values.batchUpdate({
      spreadsheetId,
      requestBody: {
        data: [
          {
            range: "Meals!A1:F1",
            values: mealsHeaders,
          },
          {
            range: "Profile!A1:F1",
            values: profileHeaders,
          },
          {
            range: "Checkups!A1:G1",
            values: checkupsHeaders,
          },
          {
            range: "Workouts!A1:J1",
            values: workoutsHeaders,
          },
        ],
        valueInputOption: "RAW",
      },
    });
  }

  // Meals methods
  async addMeal(spreadsheetId: string, meal: Meal) {
    console.log('addMeal recibió:', meal);
    console.log('Ingredientes:', meal.ingredients);

    const ingredientsStr = meal.ingredients
      .map((ing) => `${ing.name}: ${ing.amount}${ing.unit}`)
      .join("; ");

    console.log('Ingredientes string:', ingredientsStr);

    const values = [
      [
        meal.id,
        meal.date,
        meal.time,
        meal.photoUrl,
        meal.description || "",
        ingredientsStr,
      ],
    ];

    console.log('Guardando en Sheets:', values);

    await this.sheets.spreadsheets.values.append({
      spreadsheetId,
      range: "Meals!A:F",
      valueInputOption: "RAW",
      requestBody: {
        values,
      },
    });
  }

  async getMeals(spreadsheetId: string): Promise<Meal[]> {
    const response = await this.sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Meals!A2:F",
    });

    const rows = response.data.values || [];
    return rows.map((row, index) => ({
      id: row[0] || `${index}`,
      date: row[1] || "",
      time: row[2] || "",
      photoUrl: row[3] || "",
      description: row[4] || "",
      ingredients: this.parseIngredients(row[5] || ""),
    }));
  }

  async updateMeal(spreadsheetId: string, meal: Meal) {
    // Buscar la fila del meal por ID
    const response = await this.sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Meals!A:A",
    });

    const ids = response.data.values || [];
    const rowIndex = ids.findIndex((row) => row[0] === meal.id);

    if (rowIndex === -1) {
      throw new Error("Meal not found");
    }

    const ingredientsStr = meal.ingredients
      .map((ing) => `${ing.name}: ${ing.amount}${ing.unit}`)
      .join("; ");

    const values = [
      [
        meal.id,
        meal.date,
        meal.time,
        meal.photoUrl,
        meal.description || "",
        ingredientsStr,
      ],
    ];

    await this.sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `Meals!A${rowIndex + 1}:F${rowIndex + 1}`,
      valueInputOption: "RAW",
      requestBody: { values },
    });
  }

  async deleteMeal(spreadsheetId: string, mealId: string) {
    // Buscar la fila del meal por ID
    const response = await this.sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Meals!A:A",
    });

    const ids = response.data.values || [];
    const rowIndex = ids.findIndex((row) => row[0] === mealId);

    if (rowIndex === -1) {
      throw new Error("Meal not found");
    }

    // Obtener el ID de la hoja
    const spreadsheet = await this.sheets.spreadsheets.get({
      spreadsheetId,
    });

    const mealsSheet = spreadsheet.data.sheets?.find(
      (sheet) => sheet.properties?.title === "Meals"
    );

    if (!mealsSheet?.properties?.sheetId) {
      throw new Error("Meals sheet not found");
    }

    // Eliminar la fila
    await this.sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId: mealsSheet.properties.sheetId,
                dimension: "ROWS",
                startIndex: rowIndex,
                endIndex: rowIndex + 1,
              },
            },
          },
        ],
      },
    });
  }

  private parseIngredients(ingredientsStr: string) {
    if (!ingredientsStr) return [];
    return ingredientsStr.split(";").map((ing) => {
      const parts = ing.trim().match(/^(.+?):\s*(\d+(?:\.\d+)?)(g|ml|unit|oz|cup)$/);
      if (!parts) {
        return { name: ing.trim(), amount: 0, unit: "g" as const };
      }
      return {
        name: parts[1].trim(),
        amount: parseFloat(parts[2]),
        unit: parts[3] as "g" | "ml" | "unit" | "oz" | "cup",
      };
    });
  }

  // Profile methods
  async saveProfile(spreadsheetId: string, profile: ProfileData) {
    const values = [
      [
        profile.sex,
        profile.workoutsPerWeek,
        profile.height,
        profile.currentWeight,
        profile.goal,
        profile.photoUrl || "",
      ],
    ];

    // First, check if profile exists
    const existing = await this.sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Profile!A2:F2",
    });

    if (existing.data.values && existing.data.values.length > 0) {
      // Update existing
      await this.sheets.spreadsheets.values.update({
        spreadsheetId,
        range: "Profile!A2:F2",
        valueInputOption: "RAW",
        requestBody: { values },
      });
    } else {
      // Append new
      await this.sheets.spreadsheets.values.append({
        spreadsheetId,
        range: "Profile!A2:F2",
        valueInputOption: "RAW",
        requestBody: { values },
      });
    }
  }

  async getProfile(spreadsheetId: string): Promise<ProfileData | null> {
    const response = await this.sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Profile!A2:F2",
    });

    const row = response.data.values?.[0];
    if (!row) return null;

    return {
      sex: row[0] as "male" | "female" | "other",
      workoutsPerWeek: parseInt(row[1]) || 0,
      height: parseFloat(row[2]) || 0,
      currentWeight: parseFloat(row[3]) || 0,
      goal: row[4] as "deficit" | "maintenance" | "surplus",
      photoUrl: row[5] || undefined,
    };
  }

  // Checkups methods
  async addCheckup(spreadsheetId: string, checkup: Checkup) {
    const photosStr = checkup.photos.join(", ");

    const values = [
      [
        checkup.id,
        checkup.date,
        checkup.weight,
        checkup.waist,
        checkup.neck,
        photosStr,
        checkup.notes || "",
      ],
    ];

    await this.sheets.spreadsheets.values.append({
      spreadsheetId,
      range: "Checkups!A:G",
      valueInputOption: "RAW",
      requestBody: { values },
    });
  }

  async getCheckups(spreadsheetId: string): Promise<Checkup[]> {
    const response = await this.sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Checkups!A2:G",
    });

    const rows = response.data.values || [];
    return rows.map((row) => ({
      id: row[0] || "",
      date: row[1] || "",
      weight: parseFloat(row[2]) || 0,
      waist: parseFloat(row[3]) || 0,
      neck: parseFloat(row[4]) || 0,
      photos: row[5] ? row[5].split(", ") : [],
      notes: row[6] || "",
    }));
  }

  async updateCheckup(spreadsheetId: string, checkup: Checkup) {
    // Buscar la fila del checkup por ID
    const response = await this.sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Checkups!A:A",
    });

    const ids = response.data.values || [];
    const rowIndex = ids.findIndex((row) => row[0] === checkup.id);

    if (rowIndex === -1) {
      throw new Error("Checkup not found");
    }

    const photosStr = checkup.photos.join(", ");

    const values = [
      [
        checkup.id,
        checkup.date,
        checkup.weight,
        checkup.waist,
        checkup.neck,
        photosStr,
        checkup.notes || "",
      ],
    ];

    // Actualizar la fila (rowIndex + 1 porque las filas en Sheets empiezan en 1)
    await this.sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `Checkups!A${rowIndex + 1}:G${rowIndex + 1}`,
      valueInputOption: "RAW",
      requestBody: { values },
    });
  }

  async deleteCheckup(spreadsheetId: string, checkupId: string) {
    // Buscar la fila del checkup por ID
    const response = await this.sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Checkups!A:A",
    });

    const ids = response.data.values || [];
    const rowIndex = ids.findIndex((row) => row[0] === checkupId);

    if (rowIndex === -1) {
      throw new Error("Checkup not found");
    }

    // Obtener el ID de la hoja
    const spreadsheet = await this.sheets.spreadsheets.get({
      spreadsheetId,
    });

    const checkupsSheet = spreadsheet.data.sheets?.find(
      (sheet) => sheet.properties?.title === "Checkups"
    );

    if (!checkupsSheet?.properties?.sheetId) {
      throw new Error("Checkups sheet not found");
    }

    // Eliminar la fila
    await this.sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId: checkupsSheet.properties.sheetId,
                dimension: "ROWS",
                startIndex: rowIndex,
                endIndex: rowIndex + 1,
              },
            },
          },
        ],
      },
    });
  }

  // Workouts methods
  async addWorkout(spreadsheetId: string, workout: Workout) {
    const values = [
      [
        workout.id,
        workout.date,
        workout.time,
        workout.type,
        workout.duration,
        workout.intensity,
        workout.description,
        workout.photoUrl || "",
        workout.calories || "",
        workout.notes || "",
      ],
    ];

    await this.sheets.spreadsheets.values.append({
      spreadsheetId,
      range: "Workouts!A:J",
      valueInputOption: "RAW",
      requestBody: { values },
    });
  }

  async getWorkouts(spreadsheetId: string): Promise<Workout[]> {
    const response = await this.sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Workouts!A2:J",
    });

    const rows = response.data.values || [];
    return rows.map((row) => ({
      id: row[0] || "",
      date: row[1] || "",
      time: row[2] || "",
      type: (row[3] as 'strength' | 'cardio') || "strength",
      duration: parseInt(row[4]) || 0,
      intensity: (row[5] as 'low' | 'medium' | 'high') || "medium",
      description: row[6] || "",
      photoUrl: row[7] || "",
      calories: row[8] ? parseInt(row[8]) : undefined,
      notes: row[9] || "",
    }));
  }

  async updateWorkout(spreadsheetId: string, workout: Workout) {
    // Find the row by ID
    const response = await this.sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Workouts!A:A",
    });

    const ids = response.data.values || [];
    const rowIndex = ids.findIndex((row) => row[0] === workout.id);

    if (rowIndex === -1) {
      throw new Error("Workout not found");
    }

    const values = [
      [
        workout.id,
        workout.date,
        workout.time,
        workout.type,
        workout.duration,
        workout.intensity,
        workout.description,
        workout.photoUrl || "",
        workout.calories || "",
        workout.notes || "",
      ],
    ];

    await this.sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `Workouts!A${rowIndex + 1}:J${rowIndex + 1}`,
      valueInputOption: "RAW",
      requestBody: { values },
    });
  }

  async deleteWorkout(spreadsheetId: string, workoutId: string) {
    // Find the row by ID
    const response = await this.sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Workouts!A:A",
    });

    const ids = response.data.values || [];
    const rowIndex = ids.findIndex((row) => row[0] === workoutId);

    if (rowIndex === -1) {
      throw new Error("Workout not found");
    }

    // Get sheet ID
    const sheetId = await this.getSheetId(spreadsheetId, "Workouts");

    // Delete the row
    await this.sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId: sheetId,
                dimension: "ROWS",
                startIndex: rowIndex,
                endIndex: rowIndex + 1,
              },
            },
          },
        ],
      },
    });
  }

  // Data reset methods
  async deleteAllData(spreadsheetId: string) {
    try {
      // Clear all rows except headers
      await this.sheets.spreadsheets.values.batchClear({
        spreadsheetId,
        requestBody: {
          ranges: ["Meals!A2:F", "Profile!A2:F", "Checkups!A2:G", "Workouts!A2:J"],
        },
      });
    } catch (error) {
      console.error("Error clearing data:", error);
      throw error;
    }
  }

  async deleteSpreadsheet(spreadsheetId: string) {
    try {
      const drive = google.drive({ version: "v3", auth: this.auth });
      await drive.files.delete({
        fileId: spreadsheetId,
      });
    } catch (error) {
      console.error("Error deleting spreadsheet:", error);
      throw error;
    }
  }
}
