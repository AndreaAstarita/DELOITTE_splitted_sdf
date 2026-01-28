/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 * Task          Date                Author                                         Remarks
 * DT-0000      01 Enero 2022       name lastname <examle@gmail.com>       
*/
 define(['N/log','N/ui/serverWidget','N/file','N/render','N/xml','N/url', 'N/https','N/record','N/redirect'],

    
    function(log, serverWidget, file, render, xml,url,https, record, redirect) {
        function getFile(id){
            var fileXML = file.load({
                id: id
            });
            return fileXML;
        }
        function generatePdfFileFromRawXml(xmlStr, idVendorBill) {
            var FOLDER = 5398;
            var pdfFile = render.xmlToPdf({
                xmlString: xmlStr
            });
            
            pdfFile.folder = FOLDER;    // Corrisponde alla cartella "Attachment to Receive"
            pdfFile.name = 'resume_Bill_' + idVendorBill;
            var fileId = pdfFile.save()
    		log.debug('File ID...',fileId)
            return fileId;
        }

        function getFieldsImportVB(idVB){
            var importVbRecord = record.load({
                type: 'customrecord_il_import_passive_einv',
                id: idVB
            });
            objVbFields = {};
            objVbFields.vendor = importVbRecord.getValue({
                fieldId: 'custrecord_passiveeinv_vendor'
            });
            objVbFields.subsidiary = importVbRecord.getValue({
                fieldId: 'custrecord_il_passiveeinv_subsidiary'
            });
            objVbFields.date = importVbRecord.getValue({
                fieldId: 'custrecord_il_evendbill_reception_date'
            });
            objVbFields.linkPO = importVbRecord.getValue({
                fieldId: 'custrecord_il_linked_to_po'
            });
            return objVbFields;
        }

        function changeFormatDate(dataSearch){
            log.debug('dataSearch: ' + dataSearch);
            var cmdArray = dataSearch.split("-");
            for (var i = 0; i < cmdArray.length; i++){
                msgText = cmdArray[i];
            }
            newDate= String(cmdArray[2]+'/'+cmdArray[1]+'/'+cmdArray[0]);
            log.debug('newDate: ' + newDate);
            
            return newDate;
	    }   
        function convertXMLtoJSON(xmlId, template) {
            var xmlContent = file.load(xmlId).getContents();
            var matches = xmlContent.match(/<Descrizione(?:.*?)>(?:[\s\S]*?)<\/Descrizione>/g);
            var len = matches ? matches.length : 0;
            for (var i = 0; i < len; i++) {
                xmlContent = xmlContent.replace(matches[i], matches[i].replace(/"/g, '').replace(/\r\n/g, ' ').replace(/\n/g, ' '));
            }
       
            xmlContent = xmlContent.replace(/\s*xmlns\s*(:[^=]+){0,1}="[^"]*"/g, '').replace(/(<\/*)[^:\s>]*:/g, '$1').replace(/\s*xsi\s*(:[^=]+){0,1}="[^"]*"/g, '').replace(/^\uFEFF/,'');
            log.debug({
                title: 'stripping namespaces',
                details: xmlContent
            })
            var xmlTemplateFile = file.load(template).getContents();
            var renderer = render.create();
            //TODO: Fare configurabile;
            renderer.templateContent = xmlTemplateFile;
            renderer.addCustomDataSource({
                alias: 'xml',
                format: render.DataSource.XML_STRING,
                data: xmlContent
            });
            return renderer.renderAsString();
        }

        // ------------- BEGIN SUITELET ------------- //
        function onRequest(context) {
             
            // CHECK PARAMETERS:
            log.debug({
                title: 'context.request.parameters:',
                details: context.request.parameters
            })
            var idImportVendor = context.request.parameters.internalId;
            var idXML = context.request.parameters.xmlid;
            // context.response.write('Selected Text Values are : ' + idImportVendor + ' and ' + idXML);
            // END CHECK

            var fileXML = getFile(idXML);
            log.debug({
                title: 'fileXML:',
                details: fileXML
            })

            var template = '../template/IL_e_vendor_bill_template.ftl';
            var xmlJson = convertXMLtoJSON(idXML,template);
            log.debug({
                title: 'xmlJson:',
                details: xmlJson
            });
            var xmlJsonParsed = JSON.parse(xmlJson.replace(/\\/g, ' '));
            log.debug({
                title: 'xmlJsonParsed:',
                details: xmlJsonParsed
            });
            // Carico il CSS
            var templateCSS = file.load('../template/style.css').getContents(); 
            // Trasformo in stringa (altrimenti non funziona):
            templateCSS = templateCSS.toString();

            // Costruisco l'XML:
            var cedente = "<p><span>Identificativo fiscale ai fini IVA: "+xmlJsonParsed.cedente_IdPaese+xmlJsonParsed.cedente_IdCodice+"</span></p>"+
                            "<p><span>Codice fiscale: "+xmlJsonParsed.cedente_CodiceFiscale+"</span></p>"+
                            "<p><span>Denominazione: "+xmlJsonParsed.cedente_Denominazione+"</span></p>"+
                            "<p><span>Regime fiscale: "+xmlJsonParsed.cedente_RegimeFiscale+"</span></p>"+
                            "<p><span>Indirizzo: "+xmlJsonParsed.cedente_Indirizzo+"</span></p>"+
                            "<p><span>Comune: "+xmlJsonParsed.cedente_Comune +" Provincia: "+xmlJsonParsed.cedente_Provincia +"</span></p>"+
                            "<p><span>Cap: "+xmlJsonParsed.cedente_CAP+"</span></p>";
            var cessionario = "<p><span>Identificativo fiscale ai fini IVA: "+xmlJsonParsed.cessionario_IdPaese+xmlJsonParsed.cessionario_IdCodice+"</span></p>"+
                            "<p><span>Codice fiscale: "+xmlJsonParsed.cessionario_CodiceFiscale+"</span></p>"+
                            "<p><span>Denominazione: "+xmlJsonParsed.cessionario_Denominazione+"</span></p>"+
                            "<p><span>Regime fiscale: "+xmlJsonParsed.cessionario_RegimeFiscale+"</span></p>"+
                            "<p><span>Indirizzo: "+xmlJsonParsed.cessionario_Indirizzo+"</span></p>"+
                            "<p><span>Comune: "+xmlJsonParsed.cessionario_Comune +" Provincia: "+xmlJsonParsed.cessionario_Provincia +"</span></p>"+
                            "<p><span>Cap: "+xmlJsonParsed.cessionario_CAP+"</span></p>";

            var nItems = xmlJsonParsed.item__nssublist.length;
            
            var xml = "<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n" +
            "<!DOCTYPE pdf PUBLIC \"-//big.faceless.org//report\" \"report-1.1.dtd\">\n" +
            "<pdf lang=\"ru-RU\" xml:lang=\"ru-RU\">\n" +
            "<head>\n" +
            "<link rel=\"stylesheet\" type=\"text/css\" href=\"\"/>\n" +
            "<style>"+
            templateCSS +
            "</style>" +
            "</head>\n" +
            "<body font-size=\"18\">\n"+
                "<table class=\"minimalistBlack\">"+
                    "<thead>"+
                    "<tr>"+
                    "<th>Cedente/prestatore (fornitore)</th>"+
                    "<th>Cessionario/committente(cliente)</th>"+
                    "</tr>"+
                    "</thead>"+
                    "<tbody>"+
                    "<tr>"+
                    "<td>"+
                    cedente +
                    "</td>"+
                    "<td>"+
                    cessionario +
                    "</td>"+
                    "</tr>"+
                    "</tbody>"+
                "</table>"+
                "<p>&nbsp;</p>"+
                "<table class=\"minim2\">"+
                "<thead>"+
                    "<tr>"+
                    "<th><strong>Tipologia documento</strong></th>"+
                    "<th><strong>Causale</strong></th>"+
                    "<th><strong>Numero documento</strong></th>"+
                    "<th><strong>Data documento</strong></th>"+
                    "<th><strong>Codice destinatario</strong></th>"+
                    "</tr>"+
                "</thead>"+
                    "<tbody>"+
                    "<tr>"+
                    "<td>"+xmlJsonParsed.exclude__documentType+"</td>"+
                    "<td>"+xmlJsonParsed.memo+"</td>"+
                    "<td>"+xmlJsonParsed.custbody_clu_il8+"</td>"+
                    "<td>"+xmlJsonParsed.trandate__nsdate+"</td>"+
                    "<td>"+xmlJsonParsed.codice_destinatario+"</td>"+
                    "</tr>"+
                    "</tbody>"+
                "</table>"+
                "<p>&nbsp;</p>"+
                "<table class=\"minim2\">"+
                    "<thead>"+
                    "<tr>"+
                    "<th>Cod.articolo</th>"+
                    "<th>Descrizione</th>"+
                    "<th>Quantit&agrave;</th>"+
                    "<th>Prezzo unitario</th>"+
                    "<th>UM</th>"+
                    "<th>%IVA</th>"+
                    "<th>Prezzo Totale</th>"+
                    "</tr>"+
                    "</thead>"+
                    "<tbody>";
            // Loop sugli items:
            for (var i = 0; i < nItems; i++) {
                xml +="<tr>"+
                    "<td>&nbsp;</td>"+
                    "<td>"+xmlJsonParsed.item__nssublist[i].description+"</td>"+
                    "<td>"+xmlJsonParsed.item__nssublist[i].quantity__nsnumber+"</td>"+
                    "<td>"+xmlJsonParsed.item__nssublist[i].rate__nsnumber+"</td>"+
                    "<td>"+xmlJsonParsed.item__nssublist[i].um+"</td>"+
                    "<td>"+xmlJsonParsed.item__nssublist[i].taxrate+"</td>"+
                    "<td>"+xmlJsonParsed.item__nssublist[i].amount__nsnumber+"</td>"+
                    "</tr>";
            }       
            xml +="</tbody>"+
                "</table>"+
                "<p>&nbsp;</p>"+
                "<table class=\"minim2\">"+
                    "<thead>"+
                    "<tr>"+
                    "<th colspan=\"5\" scope=\"col\" style=\"background-color:#66ffff; text-align:center\"><strong>RIEPILOGHI IVA E TOTALI</strong></th>"+
                    "</tr>"+
                    "<tr>"+
                    "<th><strong>esigibilit&agrave; iva / riferimenti normativi&nbsp;</strong></th>"+
                    "<th><strong>%iva</strong></th>"+
                    "<th><strong>Spese accessorie</strong></th>"+
                    "<th><strong>Totale imposta</strong></th>"+
                    "<th><strong>Totale imponibile</strong></th>"+
                    "</tr>"+
                    "</thead>"+
                    "<tbody>"+
                    "<tr>"+
                    "<td>"+xmlJsonParsed.eligibilita_iva+"</td>"+
                    "<td>"+xmlJsonParsed.aliquota_iva+"</td>"+
                    "<td>&nbsp;</td>"+
                    "<td>"+xmlJsonParsed.tot_imposte+"</td>"+
                    "<td>"+xmlJsonParsed.tot_imponibile+"</td>"+
                    "</tr>"+
                    "</tbody>"+
                "</table>"+
                "<p>&nbsp;</p>"+
                "<table class=\"minim2\">"+
                    "<thead>"+
                    "<tr>"+
                    "<th>Importo bollo</th>"+
                    "<th>Sconto/Maggiorazione</th>"+
                    "<th>Valuta</th>"+
                    "<th>Totale documento</th>"+
                    "</tr>"+
                    "</thead>"+
                    "<tbody>"+
                    "<tr>"+
                    "<td>&nbsp;</td>"+
                    "<td>&nbsp;</td>"+
                    "<td>&nbsp;</td>"+
                    "<td>&nbsp;</td>"+
                    "</tr>"+
                    "</tbody>"+
                "</table>"+
                "<p>&nbsp;</p>"+
                "<table class=\"minim2\">"+
                    "<thead>"+
                    "<tr>"+
                    "<th>Modalit&agrave; pagamento</th>"+
                    "<th>IBAN</th>"+
                    "<th>Istituto</th>"+
                    "<th>Data scadenza</th>"+
                    "<th>"+
                    "<p>Importo</p>"+
                    "</th>"+
                    "</tr>"+
                    "</thead>"+
                    "<tbody>"+
                    "<tr>"+
                    "<td>"+xmlJsonParsed.mod_pagamento+"</td>"+
                    "<td>"+xmlJsonParsed.iban+"</td>"+
                    "<td>"+xmlJsonParsed.istituto+"</td>"+
                    "<td>"+xmlJsonParsed.data_scadenza+"</td>"+
                    "<td>"+xmlJsonParsed.importo_pagamento+"</td>"+
                    "</tr>"+
                    "</tbody>"+
                "</table>"+
            "</body>\n" +
            "</pdf>";

            // SALVO IL FILE PDF
            var fileIdXml = generatePdfFileFromRawXml(xml, idImportVendor);
            /*
            // RECUPERO CAMPI Import E-VendBill:
            var objImportVB = getFieldsImportVB(idImportVendor);
            log.debug({
                title: 'objImportVB:',
                details: objImportVB
            });
            // CREO IL VENDOR BILL:
            
            var vbMemo = 'New VB';
            var vbRecord = record.create({
                type: record.Type.VENDOR_BILL
            });

            log.debug({
                title: 'DATEPARSE:',
                details: changeFormatDate(xmlJsonParsed.custbody_clu_il7__nsdate)
            });
            

            // SETTO I CAMPI OBBLIGATORI:
            vbRecord.setValue('memo', vbMemo);
            vbRecord.setValue('customform', 50);
            vbRecord.setValue('entity', objImportVB.vendor); // custrecord_passiveeinv_vendor, account
            vbRecord.setValue('account', 111);
            vbRecord.setValue('trandate', objImportVB.date);
            vbRecord.setValue('subsidiary', objImportVB.subsidiary);
            vbRecord.setValue('custbody_clu_il7', new Date(xmlJsonParsed.custbody_clu_il7__nsdate));
            vbRecord.setValue('custbody_clu_il8', xmlJsonParsed.custbody_clu_il8);

            vbRecord.insertLine({
                sublistId: 'item',
                line: 0
                });
                
            vbRecord.setSublistValue({
                sublistId: 'expense',
                fieldId: 'account',
                line: 0,
                value: '683'
            });
            vbRecord.setSublistValue({
                sublistId: 'expense',
                fieldId: 'amount',
                line: 0,
                value: '1000'
            });
            vbRecord.setSublistValue({
                sublistId: 'expense',
                fieldId: 'taxcode',
                line: 0,
                value: '58'
            });

            var nItems = xmlJsonParsed.item__nssublist.length;
            for (var i = 0; i < nItems; i++) {
                xml +="<tr>"+
                    "<td>&nbsp;</td>"+
                    "<td>"+xmlJsonParsed.item__nssublist[i].description+"</td>"+
                    "<td>"+xmlJsonParsed.item__nssublist[i].quantity__nsnumber+"</td>"+
                    "<td>"+xmlJsonParsed.item__nssublist[i].rate__nsnumber+"</td>"+
                    "<td>"+xmlJsonParsed.item__nssublist[i].um+"</td>"+
                    "<td>"+xmlJsonParsed.item__nssublist[i].taxrate+"</td>"+
                    "<td>"+xmlJsonParsed.item__nssublist[i].amount__nsnumber+"</td>"+
                    "</tr>";
            } 

            

            var vbRecordId = vbRecord.save({
                enableSourcing: true,
                ignoreMandatoryFields: true
            });
            */
        
            // CARICO IL VENDOR BILL PASSANDO L'ID DEL PDF COME PARAMETRO:
           /*  
           var xmlObj = JSON.stringify(xmlJsonParsed);
            window.open('https://6954529-sb1.app.netsuite.com/app/accounting/transactions/vendbill.nl?idXml='+idXML
                        +'&idImportVB='+idImportVB
                        +'&xmlJsonParsed='+xmlObj,'_blank');

           
            redirect.toRecord({
                type: record.Type.VENDOR_BILL,
                parameters: {
                    'idXml': idXML,
                    'idImportVB': idImportVendor,
                    'xmlJsonParsed': JSON.stringify(xmlJsonParsed)
                }
            });
            */
            var xmlObj = JSON.stringify(xmlJsonParsed);
            log.debug({
                title: 'xmlObj:',
                details: xmlObj
            });
            /*
            context.response.sendRedirect({
                type: https.RedirectType.RECORD,
                identifier: record.Type.VENDOR_BILL,
                parameters: ({
                    idXml: idXML,
                    idImportVB: idImportVendor,
                    xmlJsonParsed: xmlObj
                })
            });
*/
            redirect.redirect({
                url: 'https://6954529-sb1.app.netsuite.com/app/accounting/transactions/vendbill.nl?compid=6954529_SB1&idXml='+fileIdXml
                +'&idImportVB='+idImportVendor
                +'&xmlJsonParsed='+xmlObj
            });
          
            // CREARE UNA SECONDA SUITELET PER APRIRE IL FILE SALVATO QUANDO VIENE CARICATA LA VENDOR BILL DA LANCIARE TRAMITE CLIENT SCRIPT

            // context.response.renderPdf(xml);

        }

        return {
            onRequest: onRequest
        };
     }
);