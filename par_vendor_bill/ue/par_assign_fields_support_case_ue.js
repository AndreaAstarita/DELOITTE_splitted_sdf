/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 * Task          Date                Author                                         Remarks
 * DT-0000      01 Enero 2022       name lastname <examle@gmail.com>
 */
define([
  "N/log",
  "N/record",
  "N/file",
  "N/render",
  "N/search",
  "N/ui/serverWidget",
  "N/runtime"
], function (log, record, file, render, search, serverWidget, runtime) {
  
  function pad2(n) {
    // always returns a string
    return (n < 10 ? "0" : "") + n;
  }

  function formatDate(date) {
    return (
      pad2(date.getDate()) +
      "/" +
      pad2(date.getMonth() + 1) +
      "/" +
      date.getFullYear()
    );
  }
  function extractTaxCode(rate) {
    var salestaxitemSearchObj = search.create({
      type: "salestaxitem",
      filters: [["country", "anyof", "IT"], "AND", ["rate", "equalto", rate]],
      columns: [
        search.createColumn({ name: "internalid", label: "Internal ID" }),
        search.createColumn({
          name: "name",
          sort: search.Sort.ASC,
          label: "Name",
        }),
      ],
    });
    var taxCode = "";
    var searchResultCount = salestaxitemSearchObj.runPaged().count;
    log.debug("salestaxitemSearchObj result count", searchResultCount);
    salestaxitemSearchObj.run().each(function (result) {
      taxCode = result.getValue({ name: "internalid" });
      return true;
    });
    return taxCode;
  }

  function getAllResults(baseSearch, getResultsFromSavedSearch) {
    var searchResults = [],
      start = 0,
      partialResults = null;
    baseSearchObj = baseSearch.run();

    var labelColums = {};

    function getLabelAndIndexValue(element, index) {
      labelColums[element.label.trim()] = index;
    }
    var columnResult = baseSearchObj.columns;
    columnResult.forEach(getLabelAndIndexValue);
    do {
      partialResults = baseSearchObj.getRange({
        start: start,
        end: start + 1000,
      });
      if (partialResults) {
        for (var i in partialResults) {
          searchResults.push(
            getResultsFromSavedSearch(
              partialResults[i],
              columnResult,
              labelColums
            )
          );
        }
      }
      start += 1000;
    } while (partialResults && partialResults.length >= 1000);
    return searchResults;
  }

  function ssResults(SavedSearch, dynamicFilters) {
    var itemSearchObj = search.load({
      id: SavedSearch,
    });

    if (dynamicFilters[0]) {
      itemSearchObj.filters = itemSearchObj.filters.concat(dynamicFilters);
    }
    var arrItems = [];
    // [{a : 'b'},{c : 'd'}];

    var searchResultCount = itemSearchObj.runPaged().count;
    log.debug("itemSearchObj result count", searchResultCount);

    var resultSet = itemSearchObj.run();

    // now take the first portion of data.
    var currentRange = resultSet.getRange({
      start: 0,
      end: 1000,
    });

    var i = 0; // iterator for all search results
    var j = 0; // iterator for current result range 0..999

    while (j < currentRange.length) {
      // take the result row
      var result = currentRange[j];
      // and use it like this....
      var objRow = [];
      var k = 0;
      for (k === 0; k < resultSet.columns.length; k++) {
        var colName = resultSet.columns[k].name;
        var colLabel = resultSet.columns[k].label;
        var colJoin = resultSet.columns[k].join;
        if (colJoin) {
          var colValue = result.getValue({ name: colName, join: colJoin });
        } else {
          var colValue = result.getValue({ name: colName });
        }
        objRow.push({
          name: colName,
          label: colLabel,
          value: colValue,
        });
      }
      arrItems.push(objRow);
      // finally:
      i++;
      j++;
      if (j == 1000) {
        // check if it reaches 1000
        j = 0; // reset j an reload the next portion
        currentRange = resultSet.getRange({
          start: i,
          end: i + 1000,
        });
      }
    }

    return arrItems;
  }

  // Funzione che restituisce gli item a partire dai Vendor:
  function getItemsByVendorCode(vendorId, vendorCodes) {
    if (vendorCodes.length > 0) {
      //FIXME: customsearch22973
      var filters = [
        ["othervendor", "anyof", vendorId],
        "AND",
        ["isinactive", "is", "F"],
      ];
      var vendorCodesFilter = [];
      vendorCodes.map(function (vendorCode) {
        vendorCodesFilter.push(["vendorcode", "is", vendorCode]);
        vendorCodesFilter.push("OR");
      });
      if (vendorCodesFilter.length != -1) {
        vendorCodesFilter.pop();
        filters.push("AND");
        filters.push(vendorCodesFilter);
      }
      log.debug("vendorCodesFilter", vendorCodesFilter);
      log.debug("filters", filters);
      var itemSearchObj = search.create({
        type: "item",
        filters: filters,
        columns: [
          search.createColumn({
            name: "internalid",
            summary: "MIN",
            label: "internalId",
          }),
          search.createColumn({
            name: "vendorcode",
            summary: "GROUP",
            label: "vendorCode",
          }),
          search.createColumn({
            name: "modified",
            summary: "MIN",
            label: "lastModified",
          }),
        ],
      });

      var getItem = function (el, columnResult, labelColums) {
        var obj = {};
        var internalId = el.getValue(columnResult[labelColums["internalId"]]);
        var vendorCode = el.getValue(columnResult[labelColums["vendorCode"]]);
        obj.internalId = internalId;
        obj.vendorCode = vendorCode;
        return obj;
      };

      var resultsList = getAllResults(itemSearchObj, getItem);
      var itemsObj = resultsList.reduce(function (accumulator, currentValue) {
        accumulator[currentValue.vendorCode] = currentValue.internalId;
        return accumulator;
      }, {});
      return itemsObj;
    } else {
      return {};
    }
  }

  function generatePdfFileFromRawXml(xmlStr, idVendorBill, folderPdf) {
    // var FOLDER = 5398;
    var pdfFile = render.xmlToPdf({
      xmlString: xmlStr,
    });

    pdfFile.folder = folderPdf; // Corrisponde alla cartella "Attachment to Receive"
    pdfFile.name = "resume_Bill_" + idVendorBill;
    var fileId = pdfFile.save();
    log.debug("File ID...", fileId);
    return fileId;
  }

  function getDefaultTaxCodes(vendorId) {
    var customrecord_il_evendbill_def_tax_codesSearchObj = search.create({
      type: "customrecord_il_evendbill_def_tax_codes",
      filters: [
        ["isinactive", "is", "F"],
        "AND",
        [
          ["custrecord_il_evendbill_vendor", "anyof", vendorId],
          "OR",
          ["custrecord_il_evendbill_vendor", "anyof", "@NONE@"],
        ],
      ],
      columns: [
        search.createColumn({
          name: "internalid",
          label: "internalId",
        }),
        search.createColumn({
          name: "custrecord_il_evendbill_tax_rate",
          label: "taxRate",
        }),
        search.createColumn({
          name: "custrecord_il_evendbill_natura",
          label: "natura",
        }),
        search.createColumn({
          name: "custrecord_il_evendbill_vendor",
          label: "vendorId",
        }),
        search.createColumn({
          name: "custrecord_il_evendbill_tax_code",
          label: "taxCodeId",
        }),
        search.createColumn({
          name: "custrecord_il_evendbill_expense_account",
          label: "expenseAccountId",
        }),
      ],
    });
    var getItem = function (el, columnResult, labelColums) {
      return {
        internalId: el.getValue(columnResult[labelColums["internalId"]]),
        taxRate: el.getValue(columnResult[labelColums["taxRate"]]),
        natura: el
          .getText(columnResult[labelColums["natura"]])
          .split("-")[0]
          .trim(),
        vendorId: el.getValue(columnResult[labelColums["vendorId"]]),
        taxCodeId: el.getValue(columnResult[labelColums["taxCodeId"]]),
        expenseAccountId: el.getValue(
          columnResult[labelColums["expenseAccountId"]]
        ),
      };
    };
    var resultsList = getAllResults(
      customrecord_il_evendbill_def_tax_codesSearchObj,
      getItem
    );
    var taxesObj = resultsList.reduce(function (accumulator, el) {
      accumulator[el.taxRate + "#" + el.natura + "#" + el.vendorId] = el;
      return accumulator;
    }, {});
    return taxesObj;
  }

  function convertXMLtoJSON(xmlId, template) {
    var xmlContent = file.load(xmlId).getContents();
    var matches = xmlContent.match(
      /<Descrizione(?:.*?)>(?:[\s\S]*?)<\/Descrizione>/g
    );
    var len = matches ? matches.length : 0;
    for (var i = 0; i < len; i++) {
      xmlContent = xmlContent.replace(
        matches[i],
        matches[i].replace(/"/g, "").replace(/\r\n/g, " ").replace(/\n/g, " ")
      );
    }

    xmlContent = xmlContent
      .replace(/\s*xmlns\s*(:[^=]+){0,1}="[^"]*"/g, "")
      .replace(/(<\/*)[^:\s>]*:/g, "$1")
      .replace(/\s*xsi\s*(:[^=]+){0,1}="[^"]*"/g, "")
      .replace(/^\uFEFF/, "");
    log.debug({
      title: "[convertXMLtoJSON] stripping namespaces",
      details: xmlContent,
    });
    var xmlTemplateFile = file.load(template).getContents();
    var renderer = render.create();
    //TODO: Fare configurabile;
    renderer.templateContent = xmlTemplateFile;
    renderer.addCustomDataSource({
      alias: "xml",
      format: render.DataSource.XML_STRING,
      data: xmlContent,
    });
    return renderer.renderAsString();
  }
  function getFieldsImportVB(idVB) {
    var importVbRecord = record.load({
      type: "customrecord_il_import_passive_einv",
      id: idVB,
    });
    objVbFields = {};

    objVbFields.internalid = importVbRecord.getValue({
      fieldId: "internalid",
    });
    objVbFields.vendor = importVbRecord.getValue({
      fieldId: "custrecord_passiveeinv_vendor",
    });
    objVbFields.vendorText = importVbRecord.getText({
      fieldId: "custrecord_passiveeinv_vendor",
    });
    objVbFields.subsidiary = importVbRecord.getValue({
      fieldId: "custrecord_il_passiveeinv_subsidiary",
    });
    objVbFields.subsidiaryText = importVbRecord.getText({
      fieldId: "custrecord_il_passiveeinv_subsidiary",
    });
    objVbFields.tranType = importVbRecord.getValue({
      fieldId: "custrecord_il_evendbill_transaction_type",
    });
    objVbFields.tranTypeText = importVbRecord.getText({
      fieldId: "custrecord_il_evendbill_transaction_type",
    });
    objVbFields.tranDate = importVbRecord.getValue({
      fieldId: "custrecord_il_evendbill_transaction_date",
    });
    objVbFields.name = importVbRecord.getValue({
      fieldId: "name",
    }); // L'ultimo pezzo dopo il '_' dovrà essere troncato.

    objVbFields.idXml = importVbRecord.getValue({
      fieldId: "custrecord_passiveeinv_file",
    });

    return objVbFields;
  }

  function getAttachFile(myRec) {
    var customrecord_il_import_passive_einvSearchObj = search.create({
      type: "customrecord_il_import_passive_einv",
      filters: [["internalidnumber", "equalto", myRec]],
      columns: [
        search.createColumn({
          name: "custrecord_passiveeinv_file",
          label: "linkFile",
        }),
        search.createColumn({
          name: "internalid",
          join: "file",
          label: "Internal ID",
        }),
      ],
    });
    log.debug({
      title: "query:",
      details: customrecord_il_import_passive_einvSearchObj,
    });

    var res = {};
    var SearchResultSet = customrecord_il_import_passive_einvSearchObj.run();

    var results = SearchResultSet.getRange(0, 1000);
    var number_of_results = results.length;
    if (number_of_results > 1) {
      log.debug({
        title: "PROBLEMA CON LA SS:",
        details:
          "la SS dovrebbe restituire un solo risultato per il record corrent. Invece ne restituisce più di uno.",
      });
    } else {
      var idFile = results[0].getValue(SearchResultSet.columns[0]); // Internal ID dell'attachment
      var intId = results[0].getValue(SearchResultSet.columns[1]);
      res.idFile = idFile;
      res.intId = intId;
    }
    return res;
  }

  function beforeLoad(context) {
    log.debug({
      title: "sono nel BeforeLoad",
    });
    // Recupero l'ID del mio User:
    var currentUserID = runtime.getCurrentUser().id;

    log.debug({
      title: "[BeforeLoad] currentUserID:",
      details: currentUserID,
    });

    var scriptObj = runtime.getCurrentScript();
    typeCase = scriptObj.getParameter({ name: "custscript_par_type_case" });
    profileParmacotto = scriptObj.getParameter({
      name: "custscript_par_profile_parmacotto",
    });

    // RECUPERO I PARAMETRI DELL'URL:
    var parms = context.request.parameters;
    log.debug({
      title: "context.request.parameters:",
      details: parms,
    });

    if (parms.idImportVB) {
      // Carico i campi dal recordtype importVB:

      var objImportVB = getFieldsImportVB(parms.idImportVB);
      log.debug({
        title: "[beforeLoad] objImportVB:",
        details: objImportVB,
      });

      var filtriSub = [];

      filtriSub.push(
        search.createFilter({
          name: "internalid",
          operator: search.Operator.ANYOF,
          values: objImportVB.subsidiary,
        })
      );
      var legalNameSubRes = ssResults(
        "customsearch_subsidiary_legal_name",
        filtriSub
      );
      log.debug({
        title: "[beforeLoad] Result SS LEgalName Subsidiary:",
        details: legalNameSubRes,
      });
      // Recupero il campo che mi interessa
      var legalName = legalNameSubRes[0].find((i) => i.name === "legalname");

      // Creo il record da popolare:
      var cRecord = context.newRecord;
      // CAPIRE A QUALI CAMPI ASSEGNARE I VALORI:
      cRecord.setValue(
        "title",
        "Chiarimento per XML da " + objImportVB.vendorText
      );

      cRecord.setValue("company", currentUserID);

      cRecord.setValue(
        "category",
        typeCase // Corrisponde a "Chiarimento XML Ft/Nc Passivo"
      );
      cRecord.setValue(
        "profile",
        profileParmacotto // Corrisponde a "Parmacotto"
      );
      cRecord.setValue(
        "custevent_par_link_evendbill",
        parms.idImportVB // Corrisponde a "Parmacotto"
      );

      cRecord.setValue(
        "incomingmessage",
        "Buongiorno, \n" +
          "è stato ricevuto un XML dal fornitore " +
          objImportVB.vendorText +
          " per la società " +
          legalName.value +
          ". \n" +
          "Si tratta di una " +
          objImportVB.tranTypeText +
          " con numero " +
          objImportVB.name.split("_")[0] +
          " con data " +
          formatDate(objImportVB.tranDate) +
          ". \n" +
          "Di seguito i dubbi/chiarimenti/integrazioni richieste ai Vostri uffici: \n" +
          "- \n" +
          "Cordiali saluti \n" +
          "Amministrazione"
      );
    } // if(parms.idXml)
  }

  function afterSubmit(context) {
    
    var currentRecordId = context.newRecord.id;
    var cRecord = context.newRecord;
    var idImportVB = cRecord.getValue({fieldId: 'custevent_par_link_evendbill'});
    if(idImportVB){
      // Allego file: 
      var xmlFile = getAttachFile(idImportVB);
      log.debug({
        title: "[beforeSubmit] currentRecordId:",
        details: currentRecordId,
      });
      
      // ATTACCO IL FILE PDF COME ATTACHMENT al record:
      record.attach({
        record: {
          type: "file",
          id: xmlFile.idFile,
        },
        to: {
          type: "supportcase",
          id: currentRecordId,
        },
      });
      var eImportVendBill = record.load({
        type: "customrecord_il_import_passive_einv",
        id: idImportVB,
      });
      eImportVendBill.setValue(
        "custrecord_il_evendbill_supportcase",
        currentRecordId
      );
      
      eImportVendBill.save();
    }
  }
  function beforeSubmit(context) {}

  return {
    beforeLoad: beforeLoad,
    afterSubmit: afterSubmit,
    beforeSubmit: beforeSubmit,
  };
});
