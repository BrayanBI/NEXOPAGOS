import Portal from "./portal";
export const dynamic="force-dynamic";
export default function Page(){return <Portal demo={!process.env.DATABASE_URL} storagePending={process.env.NODE_ENV==="production"&&!process.env.DATABASE_URL}/>}
