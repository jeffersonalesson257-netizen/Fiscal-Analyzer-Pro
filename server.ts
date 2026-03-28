import "dotenv/config";
import express from "express";
import { createServer as createViteServer } from "vite";
import multer from "multer";

const upload = multer({ storage: multer.memoryStorage() });

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok" });
  });

  // Mock database for analyzed invoices
  const invoices: any[] = [];

  app.post("/api/invoices", (req, res) => {
    try {
      const { fileName, data } = req.body;
      if (!data) {
        return res.status(400).json({ error: "No data provided" });
      }

      const newInvoice = {
        id: Date.now().toString(),
        fileName: fileName || "invoice",
        uploadDate: new Date().toISOString(),
        status: "analyzed",
        data
      };

      invoices.push(newInvoice);
      res.json(newInvoice);
    } catch (error: any) {
      console.error("Save error:", error);
      res.status(500).json({ error: error.message || "Failed to save invoice" });
    }
  });

  app.get("/api/invoices", (req, res) => {
    res.json(invoices);
  });

  app.get("/api/dashboard-stats", (req, res) => {
    const totalInvoices = invoices.length;
    const totalValue = invoices.reduce((sum, inv) => sum + (inv.data.totalValue || 0), 0);
    const totalTaxes = invoices.reduce((sum, inv) => {
      const taxes = inv.data.taxes || [];
      return sum + taxes.reduce((tSum: number, t: any) => tSum + (t.value || 0), 0);
    }, 0);
    
    const riskInvoices = invoices.filter(inv => (inv.data.riskScore || 0) > 50).length;

    res.json({
      totalInvoices,
      totalValue,
      totalTaxes,
      riskInvoices
    });
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const path = await import("path");
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  // Global error handler for API routes
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (req.path.startsWith('/api/')) {
      console.error("API Error:", err);
      res.status(err.status || 500).json({ error: err.message || "Internal Server Error" });
    } else {
      next(err);
    }
  });

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
