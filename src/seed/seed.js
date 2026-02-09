import dotenv from "dotenv";
import mongoose from "mongoose";
import { connectDb } from "../config/db.js";
import bcrypt from "bcryptjs";
import Customer from "../models/Customer.js";
import Account from "../models/Account.js";
import Card from "../models/Card.js";
import PaymentIdentifier from "../models/PaymentIdentifier.js";
import Transaction from "../models/Transaction.js";
import QrRequest from "../models/QrRequest.js";

dotenv.config();

const run = async () => {
  const rawMongoUri = process.env.MONGO_URI;
  if (!rawMongoUri) {
    throw new Error("MONGO_URI es requerida");
  }

  const normalizeMongoUri = (uri, defaultDb) => {
    if (!uri) return uri;
    try {
      const parsed = new URL(uri);
      const hasDb = parsed.pathname && parsed.pathname !== "/";
      if (hasDb) return uri;
      if (parsed.search) {
        return uri.replace("/?", `/${defaultDb}?`);
      }
      return uri.endsWith("/") ? `${uri}${defaultDb}` : `${uri}/${defaultDb}`;
    } catch {
      return uri;
    }
  };

  const mongoUri = normalizeMongoUri(rawMongoUri, "deuna");
  await connectDb(mongoUri);

  await Promise.all([
    Customer.deleteMany({}),
    Account.deleteMany({}),
    Card.deleteMany({}),
    PaymentIdentifier.deleteMany({}),
    Transaction.deleteMany({}),
    QrRequest.deleteMany({})
  ]);

  const passwordHash = await bcrypt.hash("Deuna123", 10);
  const passwordHashSimple = await bcrypt.hash("123456", 10);

  const customers = await Customer.insertMany([
    { name: "Ana Torres", email: "ana.torres@mail.com", phone: "0991000001", documentId: "0102030401", passwordHash },
    { name: "Luis Vega", email: "luis.vega@mail.com", phone: "0991000002", documentId: "0102030402", passwordHash },
    { name: "Maria Rios", email: "maria.rios@mail.com", phone: "0991000003", documentId: "0102030403", passwordHash },
    { name: "Carlos Diaz", email: "carlos.diaz@mail.com", phone: "0991000004", documentId: "0102030404", passwordHash },
    { name: "Sofia Ruiz", email: "sofia.ruiz@mail.com", phone: "0991000005", documentId: "0102030405", passwordHash },
    { name: "Diego Mora", email: "diego.mora@mail.com", phone: "0991000006", documentId: "0102030406", passwordHash },
    { name: "Valeria Paz", email: "valeria.paz@mail.com", phone: "0991000007", documentId: "0102030407", passwordHash },
    { name: "Jorge Lema", email: "jorge.lema@mail.com", phone: "0991000008", documentId: "0102030408", passwordHash },
    { name: "Camila Soto", email: "camila.soto@mail.com", phone: "0991000009", documentId: "0102030409", passwordHash },
    { name: "Juan Perez", email: "juanperez@gmail.com", phone: "0991000010", documentId: "0102030410", passwordHash: passwordHashSimple }
  ]);

  const accounts = await Account.insertMany(
    customers.map((customer, index) => ({
      customerId: customer._id,
      number: `10000000${index + 10}`,
      type: index % 2 === 0 ? "CHECKING" : "SAVINGS",
      balance: 500 + index * 125,
      currency: "USD",
      status: "ACTIVE",
      limits: { dailyTransferLimit: 500, dailyTransferUsed: 0, dailyTransferDate: "" }
    }))
  );

  await Card.insertMany(
    customers.map((customer, index) => ({
      customerId: customer._id,
      accountId: accounts[index]._id,
      brand: index % 2 === 0 ? "VISA" : "MASTERCARD",
      last4: `${4000 + index}`,
      status: "ACTIVE"
    }))
  );

  await PaymentIdentifier.insertMany([
    {
      customerId: customers[0]._id,
      accountId: accounts[0]._id,
      type: "ALIAS",
      value: "alias_ana",
      status: "ACTIVE"
    },
    {
      customerId: customers[1]._id,
      accountId: accounts[1]._id,
      type: "PHONE",
      value: "0991000002",
      status: "ACTIVE"
    },
    {
      customerId: customers[2]._id,
      accountId: accounts[2]._id,
      type: "QR",
      value: "qr_maria_01",
      status: "ACTIVE"
    },
    {
      customerId: customers[3]._id,
      accountId: accounts[3]._id,
      type: "TOKEN",
      value: "tok_carlos_01",
      status: "ACTIVE"
    },
    {
      customerId: customers[4]._id,
      accountId: accounts[4]._id,
      type: "ALIAS",
      value: "alias_sofia",
      status: "ACTIVE"
    },
    {
      customerId: customers[5]._id,
      accountId: accounts[5]._id,
      type: "PHONE",
      value: "0991000006",
      status: "ACTIVE"
    },
    {
      customerId: customers[6]._id,
      accountId: accounts[6]._id,
      type: "QR",
      value: "qr_valeria_02",
      status: "ACTIVE"
    },
    {
      customerId: customers[7]._id,
      accountId: accounts[7]._id,
      type: "TOKEN",
      value: "tok_jorge_02",
      status: "ACTIVE"
    },
    {
      customerId: customers[8]._id,
      accountId: accounts[8]._id,
      type: "ALIAS",
      value: "alias_camila",
      status: "ACTIVE"
    },
    {
      customerId: customers[9]._id,
      accountId: accounts[9]._id,
      type: "PHONE",
      value: "0991000010",
      status: "ACTIVE"
    }
  ]);

  await Transaction.insertMany([
    {
      type: "TRANSFER",
      status: "CONFIRMADA",
      amount: 50,
      fee: 0.25,
      totalDebit: 50.25,
      reference: "Pago arriendo",
      fromAccountId: accounts[0]._id,
      toAccountId: accounts[1]._id,
      trace: { createdBy: "seed", channel: "deuna", ip: "10.0.0.12", device: "web" }
    },
    {
      type: "RECARGA",
      status: "CONFIRMADA",
      amount: 120,
      fee: 0,
      totalDebit: 0,
      reference: "Recarga sueldo",
      toAccountId: accounts[2]._id,
      trace: { createdBy: "seed", channel: "deuna", ip: "10.0.0.21", device: "mobile" }
    },
    {
      type: "QR_PAYMENT",
      status: "CONFIRMADA",
      amount: 18.5,
      fee: 0,
      totalDebit: 18.5,
      reference: "Cafe de la manana",
      fromAccountId: accounts[3]._id,
      toAccountId: accounts[4]._id,
      trace: { createdBy: "seed", channel: "deuna", ip: "10.0.0.33", device: "qr" }
    },
    {
      type: "TRANSFER",
      status: "CONFIRMADA",
      amount: 300,
      fee: 1.5,
      totalDebit: 301.5,
      reference: "Transferencia interbancaria",
      fromAccountId: accounts[5]._id,
      externalDestination: {
        bankCode: "PICH",
        accountNumber: "2100012345",
        beneficiaryName: "Proveedor Atlas"
      },
      trace: { createdBy: "seed", channel: "deuna", ip: "10.0.0.44", device: "web" }
    },
    {
      type: "RECARGA",
      status: "PENDIENTE",
      amount: 70,
      fee: 0,
      totalDebit: 0,
      reference: "Recarga programada",
      toAccountId: accounts[7]._id,
      trace: { createdBy: "seed", channel: "deuna", ip: "10.0.0.55", device: "mobile" }
    },
    {
      type: "TRANSFER",
      status: "FALLIDA",
      amount: 35,
      fee: 0.18,
      totalDebit: 35.18,
      reference: "Pago taxi",
      fromAccountId: accounts[8]._id,
      toAccountId: accounts[9]._id,
      trace: { createdBy: "seed", channel: "deuna", ip: "10.0.0.66", device: "atm" }
    },
    {
      type: "RECARGA",
      status: "REVERSADA",
      amount: 95,
      fee: 0,
      totalDebit: 0,
      reference: "Recarga revertida",
      toAccountId: accounts[1]._id,
      trace: { createdBy: "seed", channel: "deuna", ip: "10.0.0.77", device: "web" }
    },
    {
      type: "TRANSFER",
      status: "CONFIRMADA",
      amount: 80,
      fee: 0.4,
      totalDebit: 80.4,
      reference: "Pago proveedor",
      fromAccountId: accounts[2]._id,
      toAccountId: accounts[0]._id,
      trace: { createdBy: "seed", channel: "deuna", ip: "10.0.0.88", device: "mobile" }
    },
    {
      type: "QR_PAYMENT",
      status: "CONFIRMADA",
      amount: 12.75,
      fee: 0,
      totalDebit: 12.75,
      reference: "Bocadillos",
      fromAccountId: accounts[6]._id,
      toAccountId: accounts[3]._id,
      trace: { createdBy: "seed", channel: "deuna", ip: "10.0.0.99", device: "qr" }
    },
    {
      type: "TRANSFER",
      status: "PENDIENTE",
      amount: 60,
      fee: 0.3,
      totalDebit: 60.3,
      reference: "Envio interbancario pendiente",
      fromAccountId: accounts[4]._id,
      externalDestination: {
        bankCode: "BPRO",
        accountNumber: "3300456789",
        beneficiaryName: "Rosa Molina"
      },
      trace: { createdBy: "seed", channel: "deuna", ip: "10.0.0.101", device: "web" }
    }
  ]);

  const now = Date.now();
  await QrRequest.insertMany([
    {
      merchantCustomerId: customers[0]._id,
      accountId: accounts[0]._id,
      amount: 25,
      currency: "USD",
      reference: "QR almuerzo",
      expiresAt: new Date(now + 10 * 60 * 1000),
      status: "PENDIENTE",
      token: "qr_token_01"
    },
    {
      merchantCustomerId: customers[1]._id,
      accountId: accounts[1]._id,
      amount: 12,
      currency: "USD",
      reference: "QR cafe",
      expiresAt: new Date(now - 5 * 60 * 1000),
      status: "EXPIRADA",
      token: "qr_token_02"
    },
    {
      merchantCustomerId: customers[2]._id,
      accountId: accounts[2]._id,
      amount: 30,
      currency: "USD",
      reference: "QR tienda",
      expiresAt: new Date(now + 20 * 60 * 1000),
      status: "PAGADA",
      token: "qr_token_03"
    },
    {
      merchantCustomerId: customers[3]._id,
      accountId: accounts[3]._id,
      amount: 8,
      currency: "USD",
      reference: "QR agua",
      expiresAt: new Date(now + 30 * 60 * 1000),
      status: "PENDIENTE",
      token: "qr_token_04"
    },
    {
      merchantCustomerId: customers[4]._id,
      accountId: accounts[4]._id,
      amount: 42,
      currency: "USD",
      reference: "QR mercado",
      expiresAt: new Date(now + 45 * 60 * 1000),
      status: "PENDIENTE",
      token: "qr_token_05"
    },
    {
      merchantCustomerId: customers[5]._id,
      accountId: accounts[5]._id,
      amount: 16,
      currency: "USD",
      reference: "QR gasolina",
      expiresAt: new Date(now - 30 * 60 * 1000),
      status: "EXPIRADA",
      token: "qr_token_06"
    },
    {
      merchantCustomerId: customers[6]._id,
      accountId: accounts[6]._id,
      amount: 55,
      currency: "USD",
      reference: "QR tienda",
      expiresAt: new Date(now + 15 * 60 * 1000),
      status: "PENDIENTE",
      token: "qr_token_07"
    },
    {
      merchantCustomerId: customers[7]._id,
      accountId: accounts[7]._id,
      amount: 5,
      currency: "USD",
      reference: "QR bocadillo",
      expiresAt: new Date(now + 25 * 60 * 1000),
      status: "PENDIENTE",
      token: "qr_token_08"
    },
    {
      merchantCustomerId: customers[8]._id,
      accountId: accounts[8]._id,
      amount: 90,
      currency: "USD",
      reference: "QR muebles",
      expiresAt: new Date(now + 60 * 60 * 1000),
      status: "PENDIENTE",
      token: "qr_token_09"
    },
    {
      merchantCustomerId: customers[9]._id,
      accountId: accounts[9]._id,
      amount: 11,
      currency: "USD",
      reference: "QR parque",
      expiresAt: new Date(now + 5 * 60 * 1000),
      status: "PENDIENTE",
      token: "qr_token_10"
    }
  ]);

  await mongoose.connection.close();
  console.log("Seed completado");
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
