import express from "express";
import cors from "cors";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  console.log("Starting BizOps server...");
  const app = express();
  const PORT = 3000;

  app.use(cors());
  app.use(express.json());

  // API Route: Create Cashfree Order (Direct REST API)
  app.post("/api/payment/create-order", async (req, res) => {
    console.log("Received create-order request:", req.body);
    try {
      const appId = process.env.CASHFREE_APP_ID || "";
      const secretKey = process.env.CASHFREE_SECRET_KEY || "";
      const isProduction = process.env.CASHFREE_ENV === "PRODUCTION";
      
      if (!appId || !secretKey) {
        console.error("Cashfree credentials missing");
        return res.status(500).json({ error: "Cashfree credentials missing. Please set CASHFREE_APP_ID and CASHFREE_SECRET_KEY in Settings." });
      }

      const { orderAmount, customerId, customerPhone, customerEmail, customerName } = req.body;

      const baseUrl = isProduction 
        ? "https://api.cashfree.com/pg/orders" 
        : "https://sandbox.cashfree.com/pg/orders";

      const orderRequest = {
        order_amount: orderAmount,
        order_currency: "INR",
        order_id: `order_${Date.now()}`,
        customer_details: {
          customer_id: customerId,
          customer_phone: customerPhone,
          customer_email: customerEmail,
          customer_name: customerName,
        },
        order_meta: {
          return_url: `${req.headers.origin}/my-bookings?order_id={order_id}`,
        },
      };

      console.log(`Calling Cashfree API: ${baseUrl}`);
      
      const response = await fetch(baseUrl, {
        method: 'POST',
        headers: {
          'x-client-id': appId,
          'x-client-secret': secretKey,
          'x-api-version': '2023-08-01',
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(orderRequest)
      });

      const data = await response.json();
      
      if (!response.ok) {
        console.error("Cashfree API Error:", data);
        return res.status(response.status).json({ error: data.message || "Failed to create order with Cashfree" });
      }

      console.log("Order created successfully:", data.order_id);
      res.json(data);
    } catch (error: any) {
      console.error("Server Error creating order:", error.message);
      res.status(500).json({ error: "Internal server error while creating payment order" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    
    app.use(vite.middlewares);
    
    // Explicit SPA fallback for development
    app.use("*", async (req, res, next) => {
      const url = req.originalUrl;
      try {
        let template = fs.readFileSync(path.resolve(__dirname, "index.html"), "utf-8");
        template = await vite.transformIndexHtml(url, template);
        res.status(200).set({ "Content-Type": "text/html" }).end(template);
      } catch (e) {
        vite.ssrFixStacktrace(e as Error);
        next(e);
      }
    });
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
