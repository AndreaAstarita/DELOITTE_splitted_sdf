{
    "exclude__documentType": "${xml.FatturaElettronica.FatturaElettronicaBody.DatiGenerali.DatiGeneraliDocumento.TipoDocumento}",
    "trandate__nsdate": "${xml.FatturaElettronica.FatturaElettronicaBody.DatiGenerali.DatiGeneraliDocumento.Data}",
    "custbody_clu_il7__nsdate": "${xml.FatturaElettronica.FatturaElettronicaBody.DatiGenerali.DatiGeneraliDocumento.Data}",
    "custbody_clu_il8": "${xml.FatturaElettronica.FatturaElettronicaBody.DatiGenerali.DatiGeneraliDocumento.Numero}",
    "memo": "${xml.FatturaElettronica.FatturaElettronicaBody.DatiGenerali.DatiGeneraliDocumento.Causale}",
    "codice_destinatario": "${xml.FatturaElettronica.FatturaElettronicaHeader.DatiTrasmissione.CodiceDestinatario}",
    "divisa":"${xml.FatturaElettronica.FatturaElettronicaBody.DatiGenerali.DatiGeneraliDocumento.Divisa}",
    "importo_tot_doc":"${xml.FatturaElettronica.FatturaElettronicaBody.DatiGenerali.DatiGeneraliDocumento.ImportoTotaleDocumento}",
    "dati_bollo":"${xml.FatturaElettronica.FatturaElettronicaBody.DatiGenerali.DatiGeneraliDocumento.DatiBollo}",
    "sconto_maggiorazione":"${xml.FatturaElettronica.FatturaElettronicaBody.DatiGenerali.DatiGeneraliDocumento.ScontoMaggiorazione}",

    "cedente_IdPaese":"${xml.FatturaElettronica.FatturaElettronicaHeader.CedentePrestatore.DatiAnagrafici.IdFiscaleIVA.IdPaese}",
    "cedente_IdCodice":"${xml.FatturaElettronica.FatturaElettronicaHeader.CedentePrestatore.DatiAnagrafici.IdFiscaleIVA.IdCodice}",
    "cedente_CodiceFiscale":"${xml.FatturaElettronica.FatturaElettronicaHeader.CedentePrestatore.DatiAnagrafici.CodiceFiscale}",
    "cedente_Denominazione":"${xml.FatturaElettronica.FatturaElettronicaHeader.CedentePrestatore.DatiAnagrafici.Anagrafica.Denominazione}",
    "cedente_RegimeFiscale":"${xml.FatturaElettronica.FatturaElettronicaHeader.CedentePrestatore.DatiAnagrafici.RegimeFiscale}",
    "cedente_Indirizzo":"${xml.FatturaElettronica.FatturaElettronicaHeader.CedentePrestatore.Sede.Indirizzo}",
    "cedente_CAP":"${xml.FatturaElettronica.FatturaElettronicaHeader.CedentePrestatore.Sede.CAP}",
    "cedente_Comune":"${xml.FatturaElettronica.FatturaElettronicaHeader.CedentePrestatore.Sede.Comune}",
    "cedente_Provincia":"${xml.FatturaElettronica.FatturaElettronicaHeader.CedentePrestatore.Sede.Provincia}",
    "cedente_Nazione":"${xml.FatturaElettronica.FatturaElettronicaHeader.CedentePrestatore.Sede.Nazione}",
     
    "cessionario_IdPaese":"${xml.FatturaElettronica.FatturaElettronicaHeader.CessionarioCommittente.DatiAnagrafici.IdFiscaleIVA.IdPaese}",
    "cessionario_IdCodice":"${xml.FatturaElettronica.FatturaElettronicaHeader.CessionarioCommittente.DatiAnagrafici.IdFiscaleIVA.IdCodice}",
    "cessionario_CodiceFiscale":"${xml.FatturaElettronica.FatturaElettronicaHeader.CessionarioCommittente.DatiAnagrafici.CodiceFiscale}",
    "cessionario_Denominazione":"${xml.FatturaElettronica.FatturaElettronicaHeader.CessionarioCommittente.DatiAnagrafici.Anagrafica.Denominazione}",
    "cessionario_RegimeFiscale":"${xml.FatturaElettronica.FatturaElettronicaHeader.CessionarioCommittente.DatiAnagrafici.RegimeFiscale}",
    "cessionario_Indirizzo":"${xml.FatturaElettronica.FatturaElettronicaHeader.CessionarioCommittente.Sede.Indirizzo}",
    "cessionario_CAP":"${xml.FatturaElettronica.FatturaElettronicaHeader.CessionarioCommittente.Sede.CAP}",
    "cessionario_Comune":"${xml.FatturaElettronica.FatturaElettronicaHeader.CessionarioCommittente.Sede.Comune}",
    "cessionario_Provincia":"${xml.FatturaElettronica.FatturaElettronicaHeader.CessionarioCommittente.Sede.Provincia}",
    "cessionario_Nazione":"${xml.FatturaElettronica.FatturaElettronicaHeader.CessionarioCommittente.Sede.Nazione}",
    
    "item__nssublist":[
        <#list xml.FatturaElettronica.FatturaElettronicaBody.DatiBeniServizi.DettaglioLinee as item>
        {
            "vendorcode": "${item.CodiceArticolo.CodiceValore}",
            "description": "${item.Descrizione}",
            "taxrate": "${item.AliquotaIVA}",
            "rate__nsnumber": "${item.PrezzoUnitario}",
            "quantity__nsnumber": "${item.Quantita}",
            "amount__nsnumber": "${item.PrezzoTotale}",
            "um":"${item.UnitaMisura}",
            "natura": "${item.Natura}"
        }<#if (item?has_next)>,</#if>
               
        <#if item.ScontoMaggiorazione>
        {
            "description": <%if item.ScontoMaggiorazione.Tipo == 'SC'>"SCONTO"<%else>"MAGGIORAZIONE"</%if>,
            "taxrate": "${item.AliquotaIVA}",
            "rate__nsnumber": "${item.ScontoMaggiorazione.Importo}",
            "quantity__nsnumber": "1",
            "amount__nsnumber": "${item.ScontoMaggiorazione.Importo}"
        }<#if (item?has_next)>,</#if>
        </#if>
        </#list>
    ],
    "ritenute__nssublist":[
        <#list xml.FatturaElettronica.FatturaElettronicaBody.DatiGenerali.DatiGeneraliDocumento.DatiRitenuta as ritenuta>
        {
            "tipo_ritenuta": "${ritenuta.TipoRitenuta}",
            "importo_ritenuta": "${ritenuta.ImportoRitenuta}",
            "aliquota_ritenuta": "${ritenuta.AliquotaRitenuta}",
            "causale_pagamento": "${ritenuta.CausalePagamento}"
        }<#if (ritenuta?has_next)>,</#if>
        </#list>
    ],
    "aliquota_iva":"${xml.FatturaElettronica.FatturaElettronicaBody.DatiBeniServizi.DatiRiepilogo.AliquotaIVA}",
    "tot_imposte":"${xml.FatturaElettronica.FatturaElettronicaBody.DatiBeniServizi.DatiRiepilogo.Imposta}",
    "tot_imponibile":"${xml.FatturaElettronica.FatturaElettronicaBody.DatiBeniServizi.DatiRiepilogo.ImponibileImporto}",
    "eligibilita_iva":"${xml.FatturaElettronica.FatturaElettronicaBody.DatiBeniServizi.DatiRiepilogo.EsigibilitaIVA}",
    "mod_pagamento":"${xml.FatturaElettronica.FatturaElettronicaBody.DatiPagamento.DettaglioPagamento.ModalitaPagamento}",
    "iban":"${xml.FatturaElettronica.FatturaElettronicaBody.DatiPagamento.DettaglioPagamento.IBAN}",
    "istituto":"${xml.FatturaElettronica.FatturaElettronicaBody.DatiPagamento.DettaglioPagamento.IstitutoFinanziario}",
    "data_scadenza":"${xml.FatturaElettronica.FatturaElettronicaBody.DatiPagamento.DettaglioPagamento.DataScadenzaPagamento}",
    "importo_pagamento":"${xml.FatturaElettronica.FatturaElettronicaBody.DatiPagamento.DettaglioPagamento.ImportoPagamento}", 
    "allegato_pdf":"${xml.FatturaElettronica.FatturaElettronicaBody.Allegati.Attachment}"
}
