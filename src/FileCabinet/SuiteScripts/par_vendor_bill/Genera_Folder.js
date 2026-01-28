function findFolder(folderName, folderParentName) {
        var customFilters = [];
        customFilters.push(["name", "is", folderName])
        customFilters.push("AND");
        customFilters.push(["parent", "anyof", (folderParentName ? folderParentName : "@NONE@")]);
        var folderSearchObj = search.create({
            type: "folder",
            filters: customFilters,
            columns: ['internalid']
        });
        var searchResultCount = folderSearchObj.runPaged().count;
        var folderId;
        if (searchResultCount >= 1) {
            folderSearchObj.run().each(function (result) {
                folderId = result.getValue({
                    name: 'internalid'
                });
                return false;
            });
        } else {
            return null
        }
        return folderId
    }

    function createFolder(nameFolder, folderParentId) {
        var folderRecord = record.create({
            type: record.Type.FOLDER,
            isDynamic: true
        });
        folderRecord.setValue({
            fieldId: 'name',
            value: nameFolder
        });
        if (folderParentId) {
            folderRecord.setValue({
                fieldId: 'parent',
                value: folderParentId
            });
        }
        var folderId = folderRecord.save({
            enableSourcing: true,
            ignoreMandatoryFields: true
        });
        return folderId;
    }

    function generateFolderFromPath(path) {
        var folderHierarchy = path.split("/")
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

// Come usarla:
var autoFolder = generateFolderFromPath('/SuiteScripts/par_customizations/par_vendor_bill');
        log.debug({
            title: 'autoFolder:',
            details: autoFolder
        });