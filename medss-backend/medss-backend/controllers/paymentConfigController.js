import PaymentConfig from "../models/PaymentConfig.js";

export const getPaymentMethods = async (req, res) => {
  const methods = await PaymentConfig.find({ enabled: true })
    .sort({ sortOrder: 1 });

  res.json(methods);
};
