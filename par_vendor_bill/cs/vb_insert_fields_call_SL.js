/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 * PER FAR FUNZIONARE QUESTO SCRIPT HO DOVUTO DISABILITARE GLI SCRIPT: 
 * 	[PAR] Exchange Rate by IL Reference Date(customscript_par_ex_rate_by_il_refdate_c)
 *  NSTS | RM - Line Validation Rebates CS(customscript_nsts_rm_linevaldnrebates_cs)
    BM CS BudgetValidations(customscript_bm_cs_budget_validations)
    SCM LC Transactions CS(customscript_scm_lc_cs_transactions)
    CS Prompt Payment Discount(customscript_cs_prompt_payment_discount)
    [PAR] Rate by kilo (customscript_par_rate_by_kilo)

 */
 define(['N/log','N/record','N/currentRecord','N/url','N/https'],

    function(log, record, cRec, url, https) {

        function getParams(){
            var objParams = {};
            var url = window.location.href;//get the URL of the page
            var params = url.split('&');//separate url and parameters
            log.debug({
                title: 'params_raw:',
                details: params
            });
            for(var x = 1; x < params.length; x++){//Iterate each parameters in the URL
                log.debug({
                    title: x,
                    details: params[x]
                });
                var key_Value_Pair= params[x].split("=");//Split the key value pair
                switch(key_Value_Pair[0]){
                    case "idXml":
                        objParams.idXml = key_Value_Pair[1];
                        break;
                    case "idImportVB":
                        objParams.idImportVB = key_Value_Pair[1];
                        break;
                    case "xmlJsonParsed":
                        objParams.xmlJsonParsed = key_Value_Pair[1].replaceAll('%22','"').replaceAll('%20',' ');
                        break;
                    case "urlPdf":
                        objParams.urlPdf = key_Value_Pair[1];
                        break;
                    default:
                        break;
                }
            }
            return objParams;
        }

        function getFieldsImportVB(idVB){
            var importVbRecord = record.load({
                type: 'customrecord_il_import_passive_einv',
                id: idVB
            });
            log.debug({
                title: 'importVbRecord:',
                details: importVbRecord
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
            objVbFields.idFile = importVbRecord.getValue({
                fieldId: 'custrecord_passiveeinv_file'
            });

            // importVbRecord.save();

            return objVbFields;
        }

        function getFile(id){
            log.debug({
                title: 'sono nel getFile:',
                details: id
            });
            var fileXML = file.load({
                id: id
            });
            log.debug({
                title: 'sono dentro il getFile:',
                details: fileXML
            });
            return fileXML;
        }

        function getSuitelet(xmlId){
            // Parametri script Suitelet:
            var script = 'customscript_retrieve_xml';
            var deployment = 'customdeploy_retrieve_xml';
            var params = '&xmlid=' + xmlId;
            log.debug({
                title: 'parameters:',
                details: params
            })
            try {
                var suiteletURL = url.resolveScript({
                    scriptId: script,
                    deploymentId: deployment
                });
                
                var response = https.post({
                    url: suiteletURL+params,
                    body: {data:'tutti i dati necessari'}
                });
                log.debug({
                    title: 'response:',
                    details: suiteletURL+': '+response +' - '+response.body
                })
                
            }
            catch(e) {
                log.error(e.toString());
            }
            
            // CSS parameters
            var leftPosition, topPosition;
            leftPosition = (window.screen.width / 2) - ((600 / 2) + 10);
            topPosition = (window.screen.height / 2) - ((600 / 2) + 50);
            //Define the window
            var cssParams = 'height=' + 600 + ' , width=' + 600;
            cssParams += ' , left=' + leftPosition + ", top=" + topPosition;
            cssParams += ' ,screenX=' + leftPosition + ' ,screenY=' + topPosition;
            cssParams += ', status=no';
            cssParams += ' ,toolbar=no';
            cssParams += ' ,menubar=no';
            cssParams += ', resizable=yes';
            cssParams += ' ,scrollbars=no';
            cssParams += ' ,location=no';
            cssParams += ' ,directories=no'

            window.open(suiteletURL+params, "RESUME XML DATAS", cssParams);
        }

        function lineInit(ctx) {}
        
        function pageInitEVB(ctx) {
            // alert('sono in pageInit');
            log.debug({
                title: 'sono in pageInit'
            });
            var params = getParams();
            log.debug({
                title: 'params:',
                details: params
            });
            if(params.idXml){
                var currentRecord = ctx.currentRecord;
                var objImportVB = getFieldsImportVB(params.idImportVB);

                if(params.xmlJsonParsed){
                    var xmlJsonString = params.xmlJsonParsed;
                    var xmlJsonParsed = JSON.parse(xmlJsonString); // FONDAMENTALE: SENZA QUESTO PASSAGGIO VIENE LETTA COME UNA STRINGA
                    log.debug({
                        title: 'xmlJsonString:',
                        details: xmlJsonString
                    });
                    log.debug({
                        title: 'typeof(xmlJsonParsed):',
                        details: typeof(xmlJsonParsed)
                    });
                    log.debug({
                        title: 'exclude__documentType:',
                        details: xmlJsonParsed.exclude__documentType
                    });
                }

                if(params.urlPdf){
                   // APRO LA FINESTRA CON IL PDF 
                }

                log.debug({
                    title: 'sono prima del getFile:',
                    details: 'id file: '+objImportVB.idFile
                });

                // PARSING DELL'XML:
                /*
                var fileXML = file.load({
                    id: params.idXml
                });
                */
                // ----------------- //

                // SETTO I CAMPI OBBLIGATORI:
                currentRecord.setValue('memo', 'vbMemo'); // Serve solo come cartina tornasole
                /*
                    QUANDO SETTO DEI CAMPI DI TIPO LISTA, COME AD ESEMPIO IL VENDOR, IL RECORD VIENE RICARICATO, ED ENTRA IN UN LOOP INFINITO.
                    PROBABILMENTE è A CAUSA DI UNO DEGLI SCRIPT CHE VENGONO ESEGUITI. pER SICUREZZA LI DISABILITO TUTTI!!!
                */                
                currentRecord.setValue('entity', objImportVB.vendor);
                currentRecord.setValue('trandate', objImportVB.date);
                currentRecord.setValue('subsidiary', objImportVB.subsidiary);
                //currentRecord.setValue('custbody_clu_il7', new Date(xmlJsonParsed.custbody_clu_il7__nsdate));
                //currentRecord.setValue('custbody_clu_il8', xmlJsonParsed.custbody_clu_il8);

                //  QUESTO è IL MODO PER CREARE LE LINEE IN UN CLIENT SCRIPT
                try{

                    var rec = cRec.get();
                    var nItems = xmlJsonParsed.item__nssublist.length;
                    for (var i = 0; i < nItems; i++) {
                        /*
                        xml +="<tr>"+
                            "<td>&nbsp;</td>"+
                            "<td>"+xmlJsonParsed.item__nssublist[i].description+"</td>"+
                            "<td>"+xmlJsonParsed.item__nssublist[i].quantity__nsnumber+"</td>"+
                            "<td>"+xmlJsonParsed.item__nssublist[i].rate__nsnumber+"</td>"+
                            "<td>"+xmlJsonParsed.item__nssublist[i].um+"</td>"+
                            "<td>"+xmlJsonParsed.item__nssublist[i].taxrate+"</td>"+
                            "<td>"+xmlJsonParsed.item__nssublist[i].amount__nsnumber+"</td>"+
                            "</tr>";
                        */
                        rec.selectNewLine({
                            sublistId: 'expense'
                        });
                        rec.setCurrentSublistValue({
                            sublistId: 'expense',
                            fieldId: 'account',
                            value: '683'
                        });
                        rec.setCurrentSublistValue({
                            sublistId: 'expense',
                            fieldId: 'amount',
                            value: 1000
                        });
                        rec.setCurrentSublistValue({
                            sublistId: 'expense',
                            fieldId: 'taxcode',
                            value: '58'
                        });
                        rec.commitLine({sublistId: 'expense'});
                    } 
                   

                }
                catch(e){
                    log.debug({
                        title: 'Errore sulla sublist:',
                        details: e.name+': '+e.message
                    });
                }
                getSuitelet(params.idXml);
            }
        }
        
        function postSourcing(ctx) {}
        
        function saveRecord(ctx) {}
        
        function sublistChanged(ctx) {}
        
        function validateDelete(ctx) {}
        
        function validateField(ctx) {}
        
        function validateInsert(ctx) {}
        
        function validateLine(ctx) {}
        
        function fieldChangedEVB(ctx) {}

        return {
                // lineInit: lineInit,
                pageInit: pageInitEVB/*,
                postSourcing : postSourcing,
                saveRecord : saveRecord,
                sublistChanged : sublistChanged,
                validateDelete : validateDelete,
                validateField : validateField,
                validateInsert : validateInsert,
                validateLine : validateLine,
                fieldChanged : fieldChangedEVB*/
            };
     }
);
