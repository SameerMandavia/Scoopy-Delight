import StaffHead from '../components/StaffHead'
import { ListBody, ListTools } from '../components/StaffList'
import useList from '../useList'

export default function AdminCustomers() {
  const list = useList('/admin/customers')
  return (
    <>
      <StaffHead id="customers" />
      <ListTools list={list} id="cq" label="Search customers" placeholder="Name or email" />
      <ListBody list={list} what="customers" none="Everyone who signs up shows up here.">
        <div className="table-responsive panel p-0">
          <table className="table admin-table at-people align-middle mb-0">
            <caption className="visually-hidden">Registered users</caption>
            <thead><tr><th scope="col">Name</th><th scope="col">Email</th><th scope="col">Role</th><th scope="col">Joined</th><th scope="col">Orders</th></tr></thead>
            <tbody>
              {list.items.map((u) => (
                <tr key={u.id}><th scope="row">{u.name}</th><td data-label="Email">{u.email}</td><td data-label="Role"><span className="tag">{u.role.toLowerCase()}</span></td><td data-label="Joined">{new Date(u.createdAt).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</td><td data-label="Orders">{u.orders}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </ListBody>
    </>
  )
}
