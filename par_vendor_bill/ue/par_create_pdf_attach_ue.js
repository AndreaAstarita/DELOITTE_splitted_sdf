/**
 * @NApiVersion 2.1
 * @NScriptType UserEventScript
 */
define([
  "N/log",
  "N/record",
  "N/file",
  "N/render",
  "N/runtime",
  "N/search",
], function (log, record, file, render, runtime, search) {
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
  function decimali(value) {
    var rounded = "0,00";
    if (value) {
      rounded = Math.round(value * 100) / 100;

      if (!isNaN(rounded)) {
        rounded = rounded.toFixed(2);
      }
    }

    if (rounded == 0) {
      return "0,00";
    }

    return rounded.replace(".", ",");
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
      title: "stripping namespaces",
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

  function escapeCharactersXml(originalString) {
    return originalString
      .replace('"', "&quot;")
      .replace("'", "&apos;")
      .replace("<", "&lt;")
      .replace(">", "&gt;")
      .replace("&", "&amp;");
  }
  function generatePdfFileFromRawXml(xmlStr, idVendorBill, folderPdf) {
    // var FOLDER = 5398;
    var fileId = "";
    // Create File
    var fileXml = file.create({
      name: "resume.xml",
      fileType: file.Type.XMLDOC,
      contents: xmlStr,
    });

    fileXml.folder = folderPdf;
    var xmlStrId = fileXml.save();
    log.debug("File ID XML...", xmlStrId);

    // Converti in pdf:
    var pdfFile = render.xmlToPdf({
      xmlString: xmlStr,
    });
    pdfFile.folder = folderPdf; // Corrisponde alla cartella "Attachment to Receive"
    pdfFile.name = "resume_Bill_" + idVendorBill;
    fileId = pdfFile.save();
    log.debug("File ID PDF...", fileId);

    return fileId;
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

  function createTableXML(classe, intestazione, valori) {
    var table = '<table class="' + classe + '"><thead><tr>';
    for (var i = 0; i < intestazione.length; i++) {
      table += "<th><strong>" + intestazione[i] + "</strong></th>";
    }
    table += "</tr></thead><tbody>";
    for (var i = 0; i < valori.length; i++) {
      table += "<tr>";
      for (var j = 0; j < valori[i].length; j++) {
        table += "<td>" + valori[i][j] + "</td>";
      }
      table += "</tr>";
    }
    table += "</tbody>" + "</table>";
    return table;
  }
  function getFile(id) {
    var fileXML = file.load({
      id: id,
    });
    return fileXML;
  }

  function beforeLoad(context) {}

  function afterSubmit(context) {}

  function beforeSubmit(context) {
    log.debug({
      title: "Before Submit",
    });

    var scriptObj = runtime.getCurrentScript();
    var FOLDERPDF = scriptObj.getParameter({
      name: "custscript_folder_pdf_files",
    });
    var idTemplateMinistero = scriptObj.getParameter({
      name: "custscript_id_template_ministero",
    });
    log.debug(
      "[main] Folder PDF: " +
        scriptObj.getParameter({ name: "custscript_folder_pdf_files" })
    );
    log.debug(
      "[main] Id Template Ministero: " +
        scriptObj.getParameter({ name: "custscript_id_template_ministero" })
    );

    var autoFolder = generateFolderFromPath(FOLDERPDF);
    log.debug({
      title: "autoFolder:",
      details: autoFolder,
    });

    var cRecord = context.newRecord;
    var idxml = cRecord.getValue("custrecord_passiveeinv_file");
    log.debug({
      title: "custrecord_passiveeinv_file:",
      details: cRecord.getValue("custrecord_passiveeinv_file"),
    });
    var filexml = getFile(idxml);
    log.debug({
      title: "filexml:",
      details: filexml,
    });
    // var xmlJson = convertXMLtoJSON(idxml, filexml);
    var template = "../template/IL_e_vendor_bill_template.ftl";
    var xmlJson = convertXMLtoJSON(idxml, template);
    log.debug({
      title: "xmlJson:",
      details: xmlJson,
    });
    var xmlJsonCorr = xmlJson.replace(/\\/g, " ");
    log.debug({
      title: "xmlJsonCorr:",
      details: xmlJsonCorr,
    });
    var xmlJsonParsed = JSON.parse(xmlJson);

    log.debug({
      title: "xmlJsonParsed:",
      details: xmlJsonParsed,
    });
    log.debug({
      title: "item__nssublist:",
      details: xmlJsonParsed["item__nssublist"],
    });

    // RICHIAMO IL TEMPLATE:
    var templateMinistero = file.load(idTemplateMinistero);
    log.debug({
      title: "templateMinistero:",
      details: templateMinistero,
    });
    try{
      var cedente = {
        cedente_IdPaese: xmlJsonParsed.cedente_IdPaes,
        cedente_IdCodice: xmlJsonParsed.cedente_IdCodice,
        cedente_CodiceFiscale: xmlJsonParsed.cedente_CodiceFiscale,
        cedente_Denominazione: escapeCharactersXml(xmlJsonParsed.cedente_Denominazione),
        cedente_RegimeFiscale: xmlJsonParsed.cedente_RegimeFiscale,
        cedente_Indirizzo: xmlJsonParsed.cedente_Indirizzo,
        cedente_Comune: xmlJsonParsed.cedente_Comune,
        cedente_Provincia: xmlJsonParsed.cedente_Provincia,
        cedente_CAP: xmlJsonParsed.cedente_CAP,
        cedente_Nazione: xmlJsonParsed.cedente_Nazione
      };
      var cessionario = {
        cessionario_IdPaese: xmlJsonParsed.cessionario_IdPaes,
        cessionario_IdCodice: xmlJsonParsed.cessionario_IdCodice,
        cessionario_CodiceFiscale: xmlJsonParsed.cessionario_CodiceFiscale,
        cessionario_Denominazione: escapeCharactersXml(xmlJsonParsed.cessionario_Denominazione),
        cessionario_Indirizzo: xmlJsonParsed.cessionario_Indirizzo,
        cessionario_Comune: xmlJsonParsed.cessionario_Comune,
        cessionario_Provincia: xmlJsonParsed.cessionario_Provincia,
        cessionario_CAP: xmlJsonParsed.cessionario_CAP,
        cessionario_Nazione: xmlJsonParsed.cessionario_Nazione
      };
      var typeDoc = {
        exclude__documentType: xmlJsonParsed.exclude__documentType,
        memo: xmlJsonParsed.memo,
        custbody_clu_il8: xmlJsonParsed.custbody_clu_il8,
        trandate__nsdate: xmlJsonParsed.trandate__nsdate,
        codice_destinatario: xmlJsonParsed.codice_destinatario
      }
      // Assegnazione articoli:
      var nItems = xmlJsonParsed.item__nssublist.length;
      var articoliArr = [];
      var art = {};
      for (var i = 0; i < nItems; i++) {
          art = {
            vendorcode: xmlJsonParsed.item__nssublist[i].vendorcode,
            description: xmlJsonParsed.item__nssublist[i].description,
            quantity__nsnumber: decimali(parseFloat(xmlJsonParsed.item__nssublist[i].quantity__nsnumber, 2)),
            rate__nsnumber: decimali(parseFloat(xmlJsonParsed.item__nssublist[i].rate__nsnumber, 2)),
            um: xmlJsonParsed.item__nssublist[i].um,
            taxrate: decimali(xmlJsonParsed.item__nssublist[i].taxrate),
            amount__nsnumber: decimali(parseFloat(xmlJsonParsed.item__nssublist[i].amount__nsnumber, 2))
          }       
          articoliArr.push(art);
      }
      log.debug({
        title: "articoliArr:",
        details: articoliArr,
      });
      
      var riepiloghi = {
        eligibilita_iva: xmlJsonParsed.eligibilita_iva,
        percIva: (xmlJsonParsed.aliquota_iva == "0.00"
                  ? xmlJsonParsed.natura
                  : decimali(xmlJsonParsed.aliquota_iva)),
        tot_imposte: decimali(xmlJsonParsed.tot_imposte),
        tot_imponibile: decimali(xmlJsonParsed.tot_imponibile)
      }

      var importi = {
        dati_bollo: ((xmlJsonParsed.dati_bollo) ? xmlJsonParsed.dati_bollo : ''),
        sconto_maggiorazione: ((xmlJsonParsed.sconto_maggiorazione) ? xmlJsonParsed.sconto_maggiorazione : ''),
        divisa: xmlJsonParsed.divisa,
        importo_tot_doc: decimali(parseFloat(xmlJsonParsed.importo_tot_doc, 2)) 
      }

      var pagamento ={
        mod_pagamento: xmlJsonParsed.mod_pagamento, 
        iban: xmlJsonParsed.iban,
        istituto: xmlJsonParsed.istituto,
        data_scadenza: xmlJsonParsed.data_scadenza,
        importo_pagamento: decimali(parseFloat(xmlJsonParsed.importo_pagamento, 2))
      }

      var nRitenute = xmlJsonParsed.ritenute__nssublist.length;
      var ritenuteArr = [];
      var rit = {};
      for (var i = 0; i < nRitenute; i++) {
        rit = {
          tipo_ritenuta: (xmlJsonParsed.ritenute__nssublist[i]
                          ? xmlJsonParsed.ritenute__nssublist[i].tipo_ritenuta
                          : ""),
          importo_ritenuta: (xmlJsonParsed.ritenute__nssublist[i]
                            ? xmlJsonParsed.ritenute__nssublist[i].importo_ritenuta
                            : ""),
          aliquota_ritenuta: (xmlJsonParsed.ritenute__nssublist[i]
                              ? xmlJsonParsed.ritenute__nssublist[i].aliquota_ritenuta
                              : ""),
          causale_pagamento: (xmlJsonParsed.ritenute__nssublist[i]
                              ? xmlJsonParsed.ritenute__nssublist[i].causale_pagamento
                              : "")                                  
          }       
          ritenuteArr.push(rit);
      }

      var renderer = render.create();
      renderer.templateContent = templateMinistero.getContents();
      
      renderer.addCustomDataSource({
        format: render.DataSource.OBJECT,
        alias: "cedente",
        data: cedente
      });
      renderer.addCustomDataSource({
        format: render.DataSource.OBJECT,
        alias: "cessionario",
        data: cessionario
      });
      renderer.addCustomDataSource({
        format: render.DataSource.OBJECT,
        alias: "typeDoc",
        data: typeDoc
      });

      var articoloRec = {articoli: articoliArr};

      log.debug({
        title: "articoloRec:",
        details: articoloRec,
      });

      renderer.addCustomDataSource({
        format: render.DataSource.OBJECT,
        alias: "articoloRec",
        data: articoloRec
      });

      renderer.addCustomDataSource({
        format: render.DataSource.OBJECT,
        alias: "typeDoc",
        data: typeDoc
      });

      renderer.addCustomDataSource({
        format: render.DataSource.OBJECT,
        alias: "riepiloghi",
        data: riepiloghi
      });

      renderer.addCustomDataSource({
        format: render.DataSource.OBJECT,
        alias: "pagamento",
        data: pagamento
      });

      renderer.addCustomDataSource({
        format: render.DataSource.OBJECT,
        alias: "importi",
        data: importi
      });

      var ritenutaRec = {ritenute: ritenuteArr};
      log.debug({
        title: "ritenutaRec:",
        details: ritenutaRec,
      });

      renderer.addCustomDataSource({
        format: render.DataSource.OBJECT,
        alias: "ritenutaRec",
        data: ritenutaRec
      });

      var contentXML = renderer.renderAsString();
      var fileObj = file.create({
          name: 'FILE_TEMPLATE',
          fileType: file.Type.XMLDOC,
          contents: contentXML
      });
      fileObj.folder = autoFolder;
      var fileIdTemplateXml = fileObj.save();
      log.debug({
        title: "fileIdTemplateXml:",
        details: fileIdTemplateXml,
      });
      var fileIdPdf = generatePdfFileFromRawXml(contentXML, cRecord.id, autoFolder);
    }
    catch(e){
      log.error({
        title: e.title,
        details: e.message,
      });
    }
    // ------ FINE RICHIAMO TEMPLATE -------- //

    // ATTACCO IL FILE PDF COME ATTACHMENT al record:
    record.attach({
      record: {
        type: "file",
        id: fileIdPdf,
      },
      to: {
        type: "customrecord_il_import_passive_einv",
        id: cRecord.id,
      },
    });

    // Attachment xml:
    var attachmentXml = xmlJsonParsed.allegato_pdf;

    log.debug({
      title: "attachmentXml:",
      details: attachmentXml,
    });

    // Solo se esiste l'allegato deve scattare questo meccanismo:
    if (attachmentXml) {
      var fileIdPdfAttach = generatePdfFileFromRawCode(attachmentXml,cRecord.id,autoFolder);
      log.debug({
        title: "fileIdPdfAttach:",
        details: fileIdPdfAttach,
      });
      record.attach({
        record: {
          type: "file",
          id: fileIdPdfAttach,
        },
        to: {
          type: "customrecord_il_import_passive_einv",
          id: cRecord.id,
        },
      });
    };
    // fine attachment
  }
  return {
    beforeLoad: beforeLoad,
    afterSubmit: afterSubmit,
    beforeSubmit: beforeSubmit,
  };
});
