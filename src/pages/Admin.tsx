import ProductionAdmin from '../cms/ProductionAdmin';
import '../cms/admin.css';
import AdminApp from '../cms/AdminApp';

export default function Admin() {
  return import.meta.env.DEV ? <AdminApp /> : <ProductionAdmin />;
}
