import { useParams } from "react-router-dom";
import DeliveryTracking from "../components/DeliveryTracking";

export default function TrackPage() {
  const { orderId } = useParams();
  return <DeliveryTracking orderId={orderId} />;
}
