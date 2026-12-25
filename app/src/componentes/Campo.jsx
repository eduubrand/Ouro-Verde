/* Rotulo + campo. Tudo que nao for "rotulo", "className" ou "dica" vai direto para o <input>. */

import { useId } from "react";

export default function Campo({ rotulo, className = "", dica, children, ...propsDoInput }) {
    const id = useId();
    return (
        <div className={`campo ${className}`}>
            <label htmlFor={id}>{rotulo}</label>
            {/* children permite trocar o <input> por outro campo: recebe o id e devolve o campo */}
            {children ? children(id) : <input id={id} type="text" {...propsDoInput} />}
            {dica}
        </div>
    );
}
