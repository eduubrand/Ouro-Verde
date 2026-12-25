import { NOMES_STATUS } from "../formatos.js";

export default function Status({ valor }) {
    return <span className={`status ${valor.toLowerCase()}`}>{NOMES_STATUS[valor] ?? valor}</span>;
}
