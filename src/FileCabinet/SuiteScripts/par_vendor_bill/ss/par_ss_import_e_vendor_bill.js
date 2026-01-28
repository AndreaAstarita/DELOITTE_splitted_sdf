var customrecord_il_import_passive_einvSearchObj = search.create({
    type: "customrecord_il_import_passive_einv",
    filters:
    [
    ],
    columns:
    [
       search.createColumn({
          name: "name",
          sort: search.Sort.ASC,
          label: "Name"
       }),
       search.createColumn({name: "custrecord_passiveeinv_vendor", label: "Vendor"}),
       search.createColumn({name: "custrecord_il_passiveeinv_subsidiary", label: "Subsidiary"}),
       search.createColumn({name: "custrecord_il_linked_to_po", label: "Linked to PO"}),
       search.createColumn({
          name: "formulatext",
          formula: "'<button><a href=\"https://6954529-sb1.app.netsuite.com/app/accounting/transactions/vendbill.nl?compid=6954529_SB1&idImportVB=' ||{internalid} ||'\">Genera Vendor Bill</a></button>'",
          label: "IperLink bottone"
       })
    ]
 });
 var searchResultCount = customrecord_il_import_passive_einvSearchObj.runPaged().count;
 log.debug("customrecord_il_import_passive_einvSearchObj result count",searchResultCount);
 customrecord_il_import_passive_einvSearchObj.run().each(function(result){
    // .run().each has a limit of 4,000 results
    return true;
 });
 
 /*
 customrecord_il_import_passive_einvSearchObj.id="customsearch1662454645924";
 customrecord_il_import_passive_einvSearchObj.title="[PAR] Importazione E-VendorBill (copy)";
 var newSearchId = customrecord_il_import_passive_einvSearchObj.save();
 */