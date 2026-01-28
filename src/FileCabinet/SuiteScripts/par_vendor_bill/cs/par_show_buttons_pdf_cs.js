/**
 * @NApiVersion 2.1
 * @NScriptType ClientScript
 * Task          Date                Author                                         Remarks
 * DT-0000      01 Enero 2022       name lastname <examle@gmail.com>
 */
define(["N/log", "N/record", "N/currentRecord","N/url"], function (log, record, currentRecord, url) {
  function lineInit(ctx) {}

  function pageInit(ctx) {
    var recId = getParameterFromURL('idImportVB');
    var recType = 'customrecord_il_import_passive_einv';
    log.debug({
      title: "[clientButton] parametri da passare alla Suitelet:",
      details: recId + ' - ' + recType,
    });
  }

  // Funzione che recupera i parametri dall'URL
  function getParameterFromURL(param) {
    if (
      (param = new RegExp("[?&]" + encodeURIComponent(param) + "=([^&]*)").exec(
        location.search
      ))
    )
      return decodeURIComponent(param[1]);
  }
  // Client Script -- Contains the function to call the Suitelet to generate the PDF and pass the internal ID of the Employee record

  function CallforSuitelet() {
    var recId = getParameterFromURL('idImportVB');
    var recType = 'customrecord_il_import_passive_einv';
    console.log({
      title: "[clientButton] parametri da passare alla Suitelet:",
      details: recId,
    });
    var suiteletURL = url.resolveScript({
      scriptId: "customscript_par_show_files_pdf_xml_sl", //Please make sure to replace this with the script ID of your Suitelet
      deploymentId: "customdeploy_par_show_files_pdf_xml_sl", //Please make sure to replace this with the deployment ID of your Suitelet
      params: {
        recId: recId,
        recType: recType,
      },
    });
    document.location = suiteletURL;
  }

  return {
    CallforSuitelet: CallforSuitelet,
    pageInit: pageInit,
  };
  return {
    pageInit: pageInit,
    clientButton: clientButton,
  };
});
