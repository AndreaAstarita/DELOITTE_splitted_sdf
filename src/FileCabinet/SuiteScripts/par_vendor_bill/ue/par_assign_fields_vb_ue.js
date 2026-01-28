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
  "N/runtime",
], function (log, record, file, render, search, serverWidget, runtime) {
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
  function generatePdfFileFromRawCode(rawCode, idVendorBill, folderPdf) {
    var fileId = "";
    var fileAttach = file.create({
      name: "Attachment_xml_" + idVendorBill + ".pdf",
      fileType: file.Type.PDF,
      contents: rawCode,
    });

    log.debug({
      title: "fileAttach:",
      details: fileAttach,
    });

    fileAttach.folder = folderPdf;
    var fileId = fileAttach.save();
    log.debug("File ID Attachment...", fileId);

    return fileId;
  }

  function findFolder(folderName, folderParentName) {
    var customFilters = [];
    customFilters.push(["name", "is", folderName]);
    customFilters.push("AND");
    customFilters.push([
      "parent",
      "anyof",
      folderParentName ? folderParentName : "@NONE@",
    ]);
    var folderSearchObj = search.create({
      type: "folder",
      filters: customFilters,
      columns: ["internalid"],
    });
    var searchResultCount = folderSearchObj.runPaged().count;
    var folderId;
    if (searchResultCount >= 1) {
      folderSearchObj.run().each(function (result) {
        folderId = result.getValue({
          name: "internalid",
        });
        return false;
      });
    } else {
      return null;
    }
    return folderId;
  }
  function createFolder(nameFolder, folderParentId) {
    var folderRecord = record.create({
      type: record.Type.FOLDER,
      isDynamic: true,
    });
    folderRecord.setValue({
      fieldId: "name",
      value: nameFolder,
    });
    if (folderParentId) {
      folderRecord.setValue({
        fieldId: "parent",
        value: folderParentId,
      });
    }
    var folderId = folderRecord.save({
      enableSourcing: true,
      ignoreMandatoryFields: true,
    });
    return folderId;
  }
  function generateFolderFromPath(path) {
    var folderHierarchy = path.split("/");
    var parentFolder = null;
    folderHierarchy.forEach(function (element) {
      if (element) {
        var folder = findFolder(element, parentFolder);
        if (!folder) {
          parentFolder = createFolder(element, parentFolder);
        } else {
          parentFolder = folder;
        }
      }
    });
    return parentFolder;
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

  function getTaxCode(payloadXML, itemIdex, taxesObj) {
    /**
     * Tax Rate + Natura + Vendor
     * Tax Rate + Natura
     * Tax Rate + Vendor
     * Tax Rate
     */
    var el = payloadXML["item__nssublist"][itemIdex];
    var taxrate = el.taxrate.replace(".00", "");
    var keyTaxRateNaturaVendor =
      taxrate + "#" + el.natura + "#" + payloadXML.vendorId;
    var keyTaxRateNatura = taxrate + "#" + el.natura + "#";
    var keyTaxRateVendor = taxrate + "#" + "#" + payloadXML.vendorId;
    var keyTaxRate = taxrate + "#" + "#";
    if (taxesObj[keyTaxRateNaturaVendor]) {
      return taxesObj[keyTaxRateNaturaVendor].taxCodeId;
    } else if (taxesObj[keyTaxRateNatura]) {
      return taxesObj[keyTaxRateNatura].taxCodeId;
    } else if (taxesObj[keyTaxRateVendor]) {
      return taxesObj[keyTaxRateVendor].taxCodeId;
    } else if (taxesObj[keyTaxRate]) {
      return taxesObj[keyTaxRate].taxCodeId;
    } else {
      return "";
    }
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
    objVbFields.vendor = importVbRecord.getValue({
      fieldId: "custrecord_passiveeinv_vendor",
    });
    objVbFields.subsidiary = importVbRecord.getValue({
      fieldId: "custrecord_il_passiveeinv_subsidiary",
    });
    objVbFields.date = importVbRecord.getValue({
      fieldId: "custrecord_il_evendbill_reception_date",
    });
    objVbFields.linkPO = importVbRecord.getValue({
      fieldId: "custrecord_il_linked_to_po",
    });
    objVbFields.idXml = importVbRecord.getValue({
      fieldId: "custrecord_passiveeinv_file",
    });

    return objVbFields;
  }

  function getAttachFile(myRec) {
    var customrecord_il_import_passive_einvSearchObj = search.create({
      type: "customrecord_il_import_passive_einv",
      filters: [
        ["internalidnumber", "equalto", myRec],
        "AND",
        ["file.name", "haskeywords", "resume"],
      ],
      columns: [
        search.createColumn({
          name: "name",
          join: "file",
          label: "Name",
        }),
        search.createColumn({
          name: "url",
          join: "file",
          label: "URL",
        }),
        search.createColumn({
          name: "internalid",
          join: "file",
          label: "Internal ID",
        }),
      ],
    });

    var res = {};
    var SearchResultSet = customrecord_il_import_passive_einvSearchObj.run();

    var results = SearchResultSet.getRange(0, 1000);
    var number_of_results = results.length;
    if (number_of_results > 1) {
      log.debug({
        title: "PROBLEMA CON LA SS:",
        details:
          "la SS dovrebbe restituire un solo risultato per il record corrent." +
          "Invece ne restituisce " +
          number_of_results,
      });
    } else {
      var idFile = results[0].getValue(SearchResultSet.columns[2]); // Internal ID dell'attachment
      var urlParziale = results[0].getValue(SearchResultSet.columns[1]);
      res.idFile = idFile;
      res.urlParziale = urlParziale;
    }
    return res;
  }

  function beforeLoad(context) {
    log.debug({
      title: "sono nel BeforeLoad",
    });

    // Recupero i parametri dell'ambiente:
    var scriptObj = runtime.getCurrentScript();
    artStandard = scriptObj.getParameter({ name: "custscript_item_std_e_vb" });
    accountId = scriptObj.getParameter({ name: "custscript_account_id" });
    csButtonPdf = scriptObj.getParameter({
      name: "custscript_par_client_script_button",
    });
    var stSuiteletLinkParam = scriptObj.getParameter({
      name: "custscript_link_SL",
    });

    log.debug(
      "[beforeLoad] Art Standard: " +
        scriptObj.getParameter({ name: "custscript_item_std_e_vb" })
    );
    log.debug(
      "[beforeLoad] Account ID: " +
        scriptObj.getParameter({ name: "custscript_account_id" })
    );

    // RECUPERO I PARAMETRI DELL'URL:
    var parms = context.request.parameters;
    log.debug({
      title: "context.request.parameters:",
      details: parms,
    });

    if (parms.idImportVB) {
      var res = getAttachFile(parms.idImportVB);
      log.debug({
        title: "res",
        details: res,
      });

      // Carico i campi dal recordtype importVB:
      var objImportVB = getFieldsImportVB(parms.idImportVB);
      log.debug({
        title: "[beforeLoad] objImportVB:",
        details: objImportVB,
      });

      // AGGIUNGO UN BOTTONE
      /*
      if (
        context.type == context.UserEventType.CREATE ||
        context.type == context.UserEventType.EDIT
      ) {
        try {
          var currentForm = context.form;
          currentForm.clientScriptFileId = csButtonPdf; //Please make sure to replace this with internal ID of 	the Client script file in the File cabinet
          currentForm.addButton({
            id: "custpage_testPrint",
            label: "Anteprima XML",
            functionName: htmlShowXml,
          });
          log.debug({
            title: "[beforeLoad] stSuiteletLinkParam:",
            details: stSuiteletLinkParam,
          });
        } catch (e) {
          log.error({
            title: e.title,
            details: e.message,
          });
        }
      }*/
      // Fine Add button

      // CASO 1: LINKED PO non flaggato
      if (objImportVB.linkPO === false) {
        var idxml = objImportVB.idXml;
        var template = "../template/IL_e_vendor_bill_template.ftl";
        var xmlJsonParsed = convertXMLtoJSON(idxml, template);
        var xmlJsonParsed = JSON.parse(xmlJsonParsed); // FONDAMENTALE
        log.debug({
          title: "[beforeLoad] xmlJsonParsed:",
          details: xmlJsonParsed,
        });

        // Creo il record da popolare:
        var cRecord = context.newRecord;
        // Popolo i campi dall'XML originale:
        cRecord.setValue(
          "custbody_clu_il7",
          new Date(xmlJsonParsed.custbody_clu_il7__nsdate)
        );
        cRecord.setValue("custbody_clu_il8", xmlJsonParsed.custbody_clu_il8);
        cRecord.setValue("subsidiary", objImportVB.subsidiary);
        cRecord.setValue("entity", objImportVB.vendor);
        cRecord.setValue("trandate", objImportVB.date);

        try {
          // Assegnazione campi di linea:
          var nItems = xmlJsonParsed.item__nssublist.length;
          log.debug({
            title: "[beforeLoad] nItems:",
            details: nItems,
          });

          // Estrazione VendorCodes:
          var vendorCodes = xmlJsonParsed["item__nssublist"].reduce(function (
            accumulator,
            currentValue
          ) {
            if (
              accumulator.indexOf(currentValue.vendorcode) == -1 &&
              currentValue.vendorcode != "" &&
              currentValue.vendorcode != null
            ) {
              accumulator.push(currentValue.vendorcode);
            }
            return accumulator;
          },
          []);
          log.debug({
            title: "[beforeLoad] vendorCodes:",
            details: vendorCodes,
          });
          // recupero i tipi Item:
          var itemsByVendorCodes = getItemsByVendorCode(
            objImportVB.vendor,
            vendorCodes
          );
          log.debug({
            title: "[beforeLoad] itemsByVendorCodes:",
            details: itemsByVendorCodes,
          });
          // Estraggo i TaxCode de Dafault per il mio Vendor:
          var defaultTaxCodes = getDefaultTaxCodes(objImportVB.vendor);
          log.debug({
            title: "[beforeLoad] defaultTaxCodes:",
            details: defaultTaxCodes,
          });

          // START ITEM LINES
          for (var i = 0; i < nItems; i++) {
            // creazione delle linee nel BeforeLoad: NON SERVE IL SELECT LINE!!!
            cRecord.insertLine({
              sublistId: "item",
              line: i,
            });
            // Se esiste un item per il vendorCode corrispondente:
            if (
              itemsByVendorCodes[xmlJsonParsed.item__nssublist[i].vendorcode]
            ) {
              cRecord.setSublistValue({
                sublistId: "item",
                fieldId: "item",
                line: i,
                value:
                  itemsByVendorCodes[
                    xmlJsonParsed.item__nssublist[i].vendorcode
                  ],
              });
            } else {
              // In caso contrario assegno l'Item standard che viene passato come parametro
              cRecord.setSublistValue({
                sublistId: "item",
                fieldId: "item",
                line: i,
                value: artStandard,
              });
            }
            cRecord.setSublistValue({
              sublistId: "item",
              fieldId: "amount",
              line: i,
              value: xmlJsonParsed.item__nssublist[i].amount__nsnumber,
            });
            cRecord.setSublistValue({
              sublistId: "item",
              fieldId: "rate",
              line: i,
              value: xmlJsonParsed.item__nssublist[i].rate__nsnumber,
            });
            cRecord.setSublistValue({
              sublistId: "item",
              fieldId: "quantity",
              line: i,
              value: xmlJsonParsed.item__nssublist[i].quantity__nsnumber,
            });
            cRecord.setSublistValue({
              sublistId: "item",
              fieldId: "description",
              line: i,
              value:
                xmlJsonParsed.item__nssublist[i].vendorcode +
                " - " +
                xmlJsonParsed.item__nssublist[i].description,
            });
            // ESTRAGGO I TAXCODES:
            // var iTaxCode = extractTaxCode(xmlJsonParsed.item__nssublist[i].taxrate);
            var taxCode = getTaxCode(xmlJsonParsed, i, defaultTaxCodes);
            log.debug({
              title: "[beforeLoad] taxCode linea " + i + ":",
              details: taxCode,
            });

            if (taxCode) {
              cRecord.setSublistValue({
                sublistId: "item",
                fieldId: "taxcode",
                line: i,
                value: taxCode,
              });
            }
          }
        } catch (e) {
          log.error({
            title: "[beforeLoad] errore popolamento righe:",
            details: e.name + ": " + e.message,
          });
        }

        // Creates a variable containing the current form
        var currentForm = context.form;

        // Adds a field with the INLINEHTML type to store the HTML String containing the <script> tag
        var field = currentForm.addField({
          id: "custpage_resume_pdf", // Sets an internal ID for the new field
          label: "PDF", // Sets a label to the new field
          type: serverWidget.FieldType.INLINEHTML, // Sets a type to the new field using enum
        });
        var urlHead = "https://" + accountId + ".app.netsuite.com";
        var html = "<script>";
        html += "require(['N/ui/message'], function (message){"; // Loads the N/ui/message module
        html +=
          'window.open("' +
          urlHead +
          res.urlParziale +
          '", "Contabilizzazione XML", height=window.screen.height, width=(window.screen.width/2))';
        html += "})";
        html += "</script>";
        // Sets the HTML string as a default value for the field
        field.defaultValue = html;

        if (
          context.type == context.UserEventType.CREATE ||
          context.type == context.UserEventType.EDIT
        ) {
          // link to original XML:
          var xmlFile = file.load(objImportVB.idXml);
          var urlParziale = xmlFile.url;
          var urlHead = "https://" + accountId + ".app.netsuite.com";
          log.debug({
            title: "[beforeLoad] Link file:",
            details: urlHead + urlParziale,
          });

          // Adds a field with the INLINEHTML type to store the HTML String containing the <script> tag
          var htmlXmlOriginale = currentForm.addField({
            id: "custpage_original_xml",
            type: serverWidget.FieldType.INLINEHTML,
            label: "Xml di Riferimento",
          });
          htmlXmlOriginale.defaultValue =
            "<br><button>" +
            '<a href="' +
            urlHead +
            urlParziale +
            '" target="_blank">XML File</a>' +
            "</button><br>";
          // Inserisco il campo nella posizione che preferisco
          currentForm.insertField({
            field: htmlXmlOriginale,
            nextfield: "customform",
          });

          var attachmentXml = xmlJsonParsed.allegato_pdf;

          log.debug({
            title: "attachmentXml:",
            details: attachmentXml,
          });

          if (attachmentXml) {
            var FOLDERPDF = scriptObj.getParameter({
              name: "custscript_folder_import_vb_files",
            });
            var autoFolder = generateFolderFromPath(FOLDERPDF);

            // Adds a field with the INLINEHTML type to store the HTML String containing the <script> tag
            var filePdf = generatePdfFileFromRawCode(
              attachmentXml,
              cRecord.id,
              autoFolder
            );
            var pdfFile = file.load(filePdf);
            var urlParzialePdf = pdfFile.url;
            var urlHead = "https://" + accountId + ".app.netsuite.com";
            log.debug({
              title: "[beforeLoad] Link file:",
              details: urlHead + urlParzialePdf,
            });

            var htmlPdfAllegatoXml = currentForm.addField({
              id: "custpage_allegato_xml",
              type: serverWidget.FieldType.INLINEHTML,
              label: "Allegato Xml",
            });
            htmlPdfAllegatoXml.defaultValue =
              "<br><button>" +
              '<a href="' +
              urlHead +
              urlParzialePdf +
              '"  target="_blank">XML Attachment</a>' +
              "</button><br>";
            // Inserisco il campo nella posizione che preferisco
            currentForm.insertField({
              field: htmlPdfAllegatoXml,
              nextfield: "custpage_original_xml",
            });
          }
        }
      }
    } // if(parms.idXml)
  }

  function afterSubmit(context) {}

  function beforeSubmit(context) {}

  return {
    beforeLoad: beforeLoad,
    afterSubmit: afterSubmit,
    beforeSubmit: beforeSubmit,
  };
});
