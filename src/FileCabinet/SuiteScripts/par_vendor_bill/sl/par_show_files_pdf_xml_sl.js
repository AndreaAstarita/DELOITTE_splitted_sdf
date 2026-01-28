/**
 * @NApiVersion 2.1
 * @NScriptType Suitelet
 * Task          Date                Author                                         Remarks
 * DT-0000      01 Enero 2022       name lastname <examle@gmail.com>       
*/
 define(['N/log','N/record','N/render','N/file'],

    function(log, record, render, file) {

        function onRequest(context) {}
        function returnPDF(context) {
            var requestparam = context.request.parameters;
            var recId = requestparam.recId;
            // var recType = requestparam.recType;

            log.debug({
              title: "[SUITELET - returnPDF] recId - recType:",
              details: recId,
            });

            var objRecord = record.load({
            type: 'customrecord_il_import_passive_einv',
            id: recId
            });

            log.debug({
              title: "[SUITELET - returnPDF] objRecord:",
              details: objRecord,
            });
            var accountId = '6954529-sb1';
            var xmlId = objRecord.getValue({fieldId: 'custrecord_passiveeinv_file'});
            var xmlFile = file.load(xmlId);
            var urlParziale = xmlFile.url;
            var urlHead = "https://" + accountId + ".app.netsuite.com";
            log.debug({
              title: "[SUITELET - returnPDF] xmlFile:",
              details: xmlFile,
            });

            context.response.write({
              output: urlHead+urlParziale
            })
            // context.response.renderPdf({xmlString: xmlFile});
          }
        return {
            onRequest: returnPDF
        };
     }
);