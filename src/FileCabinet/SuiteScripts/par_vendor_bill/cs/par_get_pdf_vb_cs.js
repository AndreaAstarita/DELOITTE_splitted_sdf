/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 * Task          Date                Author                                         Remarks
 * DT-0000      01 Enero 2022       name lastname <examle@gmail.com>       
*/
 define(['N/log','N/currentRecord','N/url', 'N/https', 'N/search'],

    function(log, currentRecord, url, https, search) {

        function getXMLID(){
            var crec = currentRecord.get();
            log.debug({
                title: 'crec:',
                details: crec
            })
            var idXml = crec.getValue({fieldId:'custrecord_passiveeinv_file'});
            log.debug({
                title: 'sono in pageInit',
                details: idXml
            })
            return idXml;
        }
        function getSuitelet(intId, xmlId, attachId){
            // Parametri script Suitelet:
            var script = 'customscript_create_popup_bill_xml';
            var deployment = 'customdeploy_create_popup_bill_xml';
            var params = '&internalId=' + intId + '&xmlid=' + xmlId + '&attachid=' + attachId;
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

            window.open(suiteletURL+params, "New Bill from XML", cssParams);
        }
        function getAttachFile(myRec){
            var customrecord_il_import_passive_einvSearchObj = search.create({
                type: "customrecord_il_import_passive_einv",
                filters:
                [
                   ["internalidnumber","equalto", myRec]
                ],
                columns:
                [
                   search.createColumn({
                      name: "name",
                      join: "file",
                      label: "Name"
                   }),
                   search.createColumn({
                      name: "url",
                      join: "file",
                      label: "URL"
                   }),
                   search.createColumn({
                      name: "internalid",
                      join: "file",
                      label: "Internal ID"
                   })
                ]
             });

            var res ={};
            var SearchResultSet = customrecord_il_import_passive_einvSearchObj.run();
            
            var results = SearchResultSet.getRange(0, 1000);
            var number_of_results = results.length;
            if(number_of_results > 1){
                log.debug({
                    title: 'PROBLEMA CON LA SS:',
                    details: 'la SS dovrebbe restituire un solo risultato per il record corrent. Invece ne restituisce più di uno.'
                })
            }
            else{
                // IN TEORIA DOVREI SCRIVERE IL NOME DEL CAMPO: file.internalid . MA DA CONSOLE HO VERIFICATO CHE NON FUNZIONA E QUINDI SONO COSTRETTO A USARE GLI INDICI.
                var idFile = results[0].getValue(SearchResultSet.columns[2]); // Internal ID dell'attachment
                var urlParziale = results[0].getValue(SearchResultSet.columns[1]);
                res.idFile = idFile;
                res.urlParziale = urlParziale;
            }
            return res;
        }

        function lineInit(ctx) {}
        
        function pageInit(ctx) {
            log.debug({
                title: 'sono in pageInit',
                details: ''
            })
            var crec = currentRecord.get();
            log.debug({
                title: 'internalId',
                details: crec.id
            })
            var res = getAttachFile(crec.id);
            log.debug({
                title: 'res',
                details: res
            })
            /*
            var urlHead = 'https://6954529-sb1.app.netsuite.com';
            window.open(urlHead+res.urlParziale,'XML riassuntivo');
            */
 
            var xmlid = getXMLID();
            // alert('id xml = '+xmlid);
            /*
            IL REDIRECT NON FUNZIONA NEL CLIENT SCRIPT!!!
            redirect.redirect({
                url: 'https://6954529-sb1.app.netsuite.com/app/accounting/transactions/vendbill.nl?compid=6954529_SB1&idXml='+xmlid
                +'&idImportVB='+crec.id
                +'&urlPdf='+res.urlParziale
            });
            */
            var parametri = '&idXml='+xmlid
                            +'&idImportVB='+crec.id
                            +'&urlPdf='+res.urlParziale;

            var urlVB = 'https://6954529-sb1.app.netsuite.com/app/accounting/transactions/vendbill.nl?compid=6954529_SB1';
            window.open(urlVB+parametri,'Creazione Vendor Bill');

            // getSuitelet(crec.id, xmlid, res.urlParziale);
            
            return true;
        }
        
        function postSourcing(ctx) {}
        
        function saveRecord(ctx) {}
        
        function sublistChanged(ctx) {}
        
        function validateDelete(ctx) {}
        
        function validateField(ctx) {}
        
        function validateInsert(ctx) {}
        
        function validateLine(ctx) {}
        
        function fieldChanged(ctx) {}

        return {
                // lineInit: lineInit,
                pageInit: pageInit,
                /*postSourcing : postSourcing,
                saveRecord : saveRecord,
                sublistChanged : sublistChanged,
                validateDelete : validateDelete,
                validateField : validateField,
                validateInsert : validateInsert,
                validateLine : validateLine,
                fieldChanged : fieldChanged,*/
                getXMLID: getXMLID
            };
     }
);
