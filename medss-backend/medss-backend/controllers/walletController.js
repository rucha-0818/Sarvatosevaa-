// controllers/walletController.js
import Wallet from "../models/Wallet.js";
import WalletTransaction from "../models/WalletTransaction.js";
import Order from "../models/Order.js";
import DeliveryBoy from "../models/DeliveryBoy.js";

/**
 * Helper: getOrCreate wallet
 */
async function findOrCreateWallet(deliveryBoyId) {
  let wallet = await Wallet.findOne({ deliveryBoy: deliveryBoyId });
  if (!wallet) {
    wallet = await Wallet.create({ deliveryBoy: deliveryBoyId });
  }
  return wallet;
}

/**
 * GET /api/wallet/me  (deliveryBoyAuth)
 */
export const getMyWallet = async (req, res) => {
  try {
    const deliveryBoyId = req.deliveryBoy._id;
    const wallet = await findOrCreateWallet(deliveryBoyId);

    const txs = await WalletTransaction.find({ wallet: wallet._id }).sort({ createdAt: -1 });

    return res.json({ wallet, txs });
  } catch (err) {
    console.error("WALLET GET ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * POST /api/wallet/withdraw  (deliveryBoyAuth)
 * body: { amount }
 * creates a PENDING withdraw tx and deducts balance immediately (so double withdraws are avoided).
 */
export const withdrawRequest = async (req, res) => {
  try {
    const deliveryBoyId = req.deliveryBoy._id;
    const { amount } = req.body;
    const num = Number(amount || 0);
    if (!num || num <= 0) return res.status(400).json({ message: "Invalid amount" });

    const wallet = await findOrCreateWallet(deliveryBoyId);
    if (wallet.balance < num) return res.status(400).json({ message: "Insufficient balance" });

    wallet.balance -= num;
    wallet.totalWithdrawn += num;
    await wallet.save();

    const tx = await WalletTransaction.create({
      wallet: wallet._id,
      type: "WITHDRAW",
      amount: num,
      status: "PENDING",
      note: "Withdraw request by delivery boy"
    });

    return res.json({ message: "Withdraw request submitted", wallet, tx });
  } catch (err) {
    console.error("WALLET WITHDRAW ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * POST /api/wallet/credit
 * body: { deliveryBoyId, orderId, amount, note }  // used for manual/admin credit
 */
export const adminCredit = async (req, res) => {
  try {
    const { deliveryBoyId, orderId, amount, note } = req.body;
    if (!deliveryBoyId || !amount) return res.status(400).json({ message: "Missing params" });

    const wallet = await findOrCreateWallet(deliveryBoyId);
    const num = Number(amount);

    wallet.balance += num;
    wallet.totalEarned += num;
    await wallet.save();

    const tx = await WalletTransaction.create({
      wallet: wallet._id,
      type: "CREDIT",
      amount: num,
      orderId: orderId || null,
      note: note || `Manual credit${orderId ? ` for order ${orderId}` : ""}`,
      status: "COMPLETED"
    });

    return res.json({ message: "Wallet credited", wallet, tx });
  } catch (err) {
    console.error("WALLET CREDIT ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * POST /api/wallet/order-delivered
 * body: { orderId }
 * Called when an order is delivered — credits delivery boy automatically.
 */
export const orderDelivered = async (req, res) => {
  try {
    const { orderId } = req.body;
    if (!orderId) return res.status(400).json({ message: "Missing orderId" });

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: "Order not found" });

    // ensure order has deliveryBoy
    if (!order.deliveryBoy) return res.status(400).json({ message: "Order has no assigned delivery boy" });

    // Determine amount: priority
    // 1) if order has deliveryEarning (custom) use it
    // 2) else use env DELIVERY_EARNING_PER_ORDER or default 40
    let earning = Number(order.deliveryEarning || process.env.DELIVERY_EARNING_PER_ORDER || 40);
    earning = Number(earning);

    const wallet = await findOrCreateWallet(order.deliveryBoy);

    wallet.balance += earning;
    wallet.totalEarned += earning;
    await wallet.save();

    const tx = await WalletTransaction.create({
      wallet: wallet._id,
      type: "CREDIT",
      amount: earning,
      orderId: order._id,
      note: `Earning from order ${order._id}`,
      status: "COMPLETED"
    });

    return res.json({ message: "Delivery credited", wallet, tx });
  } catch (err) {
    console.error("WALLET ORDER-DELIVERED ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * POST /api/wallet/withdraw/:txId/approve  (admin endpoint)
 */
export const approveWithdraw = async (req, res) => {
  try {
    const { txId } = req.params;
    const tx = await WalletTransaction.findById(txId);
    if (!tx) return res.status(404).json({ message: "Transaction not found" });
    if (tx.type !== "WITHDRAW") return res.status(400).json({ message: "Not a withdraw TX" });

    tx.status = "COMPLETED";
    await tx.save();
    return res.json({ message: "Withdraw approved", tx });
  } catch (err) {
    console.error("APPROVE WITHDRAW ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
};

/**
 * POST /api/wallet/withdraw/:txId/reject  (admin endpoint)
 * On rejection we refund the amount back into the wallet and mark tx REJECTED.
 */
export const rejectWithdraw = async (req, res) => {
  try {
    const { txId } = req.params;
    const tx = await WalletTransaction.findById(txId);
    if (!tx) return res.status(404).json({ message: "Transaction not found" });
    if (tx.type !== "WITHDRAW") return res.status(400).json({ message: "Not a withdraw TX" });

    if (tx.status !== "PENDING") return res.status(400).json({ message: "Withdraw not pending" });

    // refund
    const wallet = await Wallet.findById(tx.wallet);
    if (!wallet) return res.status(404).json({ message: "Wallet not found" });

    wallet.balance += tx.amount;
    wallet.totalWithdrawn -= tx.amount;
    await wallet.save();

    tx.status = "REJECTED";
    await tx.save();

    return res.json({ message: "Withdraw rejected and refunded", tx, wallet });
  } catch (err) {
    console.error("REJECT WITHDRAW ERROR:", err);
    return res.status(500).json({ message: "Server error" });
  }
};
